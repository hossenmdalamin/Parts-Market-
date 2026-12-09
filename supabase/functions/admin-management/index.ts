import { createClient } from "npm:@supabase/supabase-js@2";

function allowedOrigin(request: Request): string | null {
  const origin = request.headers.get("Origin");
  if (!origin) return null;
  const configured = (Deno.env.get("PARTS_MARKET_ALLOWED_ORIGINS") || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const allowed = new Set(["https://parts-market.pages.dev", ...configured]);
  return allowed.has(origin) ? origin : "";
}
const permissionKeys = [
  "dashboard.view","products.view","products.create","products.edit","products.delete",
  "categories.manage","orders.view","orders.update","orders.delete","customers.view",
  "coupons.manage","stock.view","stock.manage","reports.view","reports.export",
  "settings.manage","activity_logs.view","growth.view",
  "bike_models.manage","marketing.recovery",
  "products.name_edit","products.price_edit","products.image_edit","products.description_edit",
  "orders.status_update","orders.steadfast_book","orders.steadfast_track",
  "settings.store_profile","settings.contact_phone","settings.branding","settings.social_links","settings.ticker",
];
const defaults = Object.fromEntries(permissionKeys.map((key) => [key,
  ["dashboard.view","products.view","orders.view","customers.view"].includes(key)
]));

// Auth.getUser(token) verifies the JWT with Supabase. Only after that verification,
// read the signed AAL claim to enforce the caller's MFA assurance level.
function getVerifiedAal(token: string): string | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")));
    return typeof claims.aal === "string" ? claims.aal : null;
  } catch {
    return null;
  }
}


function getVerifiedEmailMfa(token: string): boolean {
  try {
    const payload = token.split(".")[1];
    if (!payload) return false;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")));
    return claims.pm_email_mfa === true && Number(claims.pm_email_mfa_until) > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

async function listAllAuthUsers(admin: any): Promise<any[]> {
  const users: any[] = [];
  const perPage = 1000;
  for (let page = 1; page <= 1000; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) throw error;
    users.push(...(data.users ?? []));
    if ((data.users ?? []).length < perPage) return users;
  }
  throw new Error("Auth user pagination exceeded the safety limit.");
}

async function findAuthUserByEmail(admin: any, email: string): Promise<any | null> {
  const perPage = 1000;
  for (let page = 1; page <= 1000; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) throw error;
    const found = (data.users ?? []).find((user: any) => user.email?.toLowerCase() === email);
    if (found) return found;
    if ((data.users ?? []).length < perPage) return null;
  }
  throw new Error("Auth user pagination exceeded the safety limit.");
}

Deno.serve(async (req) => {
  const origin = allowedOrigin(req);
  if (origin === "") return new Response("Origin not allowed", { status: 403 });
  const cors: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
  };
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...cors, "Content-Type": "application/json" },
  });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEY");
    if (!serviceKey) return reply({ error: "Server admin key is not configured." }, 500);
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token || token === authHeader) return reply({ error: "Authentication required." }, 401);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) return reply({ error: "Invalid session." }, 401);
    // getUser(token) above has already validated this JWT with Supabase Auth.
    // The service-role client has no caller session, so MFA must be checked
    // from the verified caller JWT's aal claim rather than the admin client's MFA API.
    if (getVerifiedAal(token) !== "aal2" && !getVerifiedEmailMfa(token)) return reply({ error: "Main Admin MFA verification is required.", code: "MFA_AAL2_REQUIRED" }, 403);
    const actorId = authData.user.id;
    const { data: actor, error: actorError } = await admin.from("profiles").select("role").eq("id", actorId).single();
    if (actorError || actor?.role !== "main_admin") return reply({ error: "Main Admin access required." }, 403);

    const body = await req.json();
    const action = body?.action;
    if (action === "list") {
      const { data: profiles, error } = await admin.from("profiles").select("id,role").eq("role", "admin");
      if (error) throw error;
      const { data: accessRows, error: accessError } = await admin.from("admin_permissions").select("user_id,permissions,is_active,updated_at");
      if (accessError) throw accessError;
      const users = await listAllAuthUsers(admin);
      const byId = new Map(users.map((u) => [u.id, u]));
      const mainAdminCount = (await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "main_admin")).count ?? 0;
      const totalAdminCount = (profiles ?? []).length + mainAdminCount;
      const activeCount = (accessRows ?? []).filter((a) => a.is_active).length;
      const inactiveCount = (profiles ?? []).length - activeCount;
      return reply({ stats: { total_users: users.length, total_customers: Math.max(0, users.length - totalAdminCount), total_admins: totalAdminCount, main_admins: mainAdminCount, active_admins: activeCount, inactive_admins: inactiveCount }, admins: (profiles ?? []).map((p) => {
        const u = byId.get(p.id);
        const access = (accessRows ?? []).find((a) => a.user_id === p.id);
        return { id: p.id, email: u?.email ?? "(email unavailable)", created_at: u?.created_at, last_sign_in_at: u?.last_sign_in_at, is_active: access?.is_active ?? false, permissions: access?.permissions ?? {} };
      }) });
    }
    if (action === "resend_verification") {
      const email = String(body.email ?? "").trim().toLowerCase();
      if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return reply({ error: "সঠিক ইমেইল ঠিকানা লিখুন।" }, 400);
      const existingUser = await findAuthUserByEmail(admin, email);
      if (!existingUser) return reply({ error: "এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি। নতুন Admin হলে Invitation ব্যবহার করুন।", code: "ACCOUNT_NOT_FOUND" }, 404);
      if (existingUser.email_confirmed_at) return reply({ error: "এই ইমেইলটি ইতিমধ্যে Verified। এখন বিদ্যমান অ্যাকাউন্ট অনুমোদন করুন।", code: "EMAIL_ALREADY_VERIFIED" }, 409);
      const { error: resendError } = await admin.auth.resend({ type: "signup", email });
      if (resendError) {
        const message = String(resendError.message ?? "");
        if (resendError.status === 429 || /rate.?limit|too many requests/i.test(message)) {
          return reply({ error: "Verification ইমেইল পাঠানোর সীমা পূর্ণ হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।", code: "EMAIL_RATE_LIMITED" }, 429);
        }
        throw resendError;
      }
      return reply({ success: true, verification_sent: true, email });
    }
    if (action === "approve_existing") {
      const email = String(body.email ?? "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({ error: "সঠিক ইমেইল ঠিকানা লিখুন।" }, 400);
      const existingUser = await findAuthUserByEmail(admin, email);
      if (!existingUser) return reply({ error: "এই ইমেইলে কোনো বিদ্যমান অ্যাকাউন্ট পাওয়া যায়নি। আগে Customer-কে স্বাভাবিকভাবে অ্যাকাউন্ট তৈরি করতে বলুন।", code: "ACCOUNT_NOT_FOUND" }, 404);
      if (!existingUser.email_confirmed_at) return reply({ error: "এই অ্যাকাউন্টের ইমেইল এখনো Verified নয়। অ্যাকাউন্টধারীকে আগে ইমেইল যাচাই করতে হবে।", code: "EMAIL_NOT_VERIFIED" }, 403);
      if (existingUser.id === actorId) return reply({ error: "নিজের অ্যাকাউন্টকে এভাবে Admin করা যাবে না।" }, 400);
      const { data: existingProfile, error: profileLookupError } = await admin.from("profiles").select("role").eq("id", existingUser.id).maybeSingle();
      if (profileLookupError) throw profileLookupError;
      if (existingProfile?.role === "main_admin") return reply({ error: "Main Admin অ্যাকাউন্ট পরিবর্তন করা যাবে না।" }, 409);
      if (existingProfile?.role === "admin") return reply({ success: true, already_admin: true, email });
      const { error: promoteError } = await admin.from("profiles").upsert({ id: existingUser.id, role: "admin" }, { onConflict: "id" });
      if (promoteError) throw promoteError;
      const { error: permissionError } = await admin.from("admin_permissions").upsert({ user_id: existingUser.id, permissions: defaults, is_active: true, updated_by: actorId }, { onConflict: "user_id" });
      if (permissionError) throw permissionError;
      await admin.from("admin_activity_logs").insert({ actor_id: actorId, actor_email: authData.user.email, action: "admin.approve_existing", entity_type: "admin", entity_id: existingUser.id, after_data: { email, email_verified: true, permissions: defaults } });
      return reply({ success: true, approved_existing: true, email });
    }
    if (action === "invite") {
      const email = String(body.email ?? "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({ error: "সঠিক ইমেইল ঠিকানা লিখুন।" }, 400);
      // Do not send another invitation when the address already has an Auth account.
      const existing = await findAuthUserByEmail(admin, email);
      if (existing) {
        const { data: existingProfile, error: existingProfileError } = await admin.from("profiles").select("role").eq("id", existing.id).maybeSingle();
        if (existingProfileError) throw existingProfileError;
        if (existingProfile?.role === "admin") return reply({ success: true, already_admin: true, email });
        return reply({ error: "এই ইমেইল দিয়ে আগে থেকেই একটি অ্যাকাউন্ট আছে। আগে থেকে থাকা অ্যাকাউন্টকে Admin করতে ‘বিদ্যমান অ্যাকাউন্ট অনুমোদন’ ব্যবহার করুন; ইমেইল Verified না হলে আগে সেটি যাচাই করতে হবে।", code: "ACCOUNT_ALREADY_EXISTS" }, 409);
      }
      const { data, error } = await admin.auth.admin.inviteUserByEmail(email);
      if (error) {
        const message = String(error.message ?? "");
        if (error.status === 429 || /rate.?limit|too many requests/i.test(message)) {
          return reply({ error: "Supabase ইমেইল পাঠানোর সীমা পূর্ণ হয়েছে। বারবার চেষ্টা করবেন না। Custom SMTP চালু হলে আবার চেষ্টা করুন।", code: "EMAIL_RATE_LIMITED", retry_after_seconds: null }, 429);
        }
        if (/already registered|already been registered|user already/i.test(message)) {
          return reply({ error: "এই ইমেইল দিয়ে আগে থেকেই একটি অ্যাকাউন্ট আছে।", code: "ACCOUNT_ALREADY_EXISTS" }, 409);
        }
        throw error;
      }
      const invited = data.user;
      if (!invited) throw new Error("Invite did not return a user.");
      const { error: profileError } = await admin.from("profiles").upsert({ id: invited.id, role: "admin" }, { onConflict: "id" });
      if (profileError) throw profileError;
      const { error: permissionError } = await admin.from("admin_permissions").upsert({ user_id: invited.id, permissions: defaults, is_active: true, updated_by: actorId }, { onConflict: "user_id" });
      if (permissionError) throw permissionError;
      await admin.from("admin_activity_logs").insert({ actor_id: actorId, actor_email: authData.user.email, action: "admin.invite", entity_type: "admin", entity_id: invited.id, after_data: { email } });
      return reply({ success: true, email });
    }
    if (action === "remove") {
      const targetId = String(body.user_id ?? "");
      if (!targetId || targetId === actorId) return reply({ error: "নিজের বা Main Admin অ্যাকাউন্ট Remove করা যাবে না।" }, 400);
      const { data: target, error: targetError } = await admin.from("profiles").select("role").eq("id", targetId).single();
      if (targetError || target?.role !== "admin") return reply({ error: "শুধু সাধারণ Admin Remove করা যাবে।" }, 404);
      const { error: demoteError } = await admin.from("profiles").update({ role: "customer" }).eq("id", targetId);
      if (demoteError) throw demoteError;
      const { error: permissionDeleteError } = await admin.from("admin_permissions").delete().eq("user_id", targetId);
      if (permissionDeleteError) throw permissionDeleteError;
      await admin.from("admin_activity_logs").insert({ actor_id: actorId, actor_email: authData.user.email, action: "admin.remove", entity_type: "admin", entity_id: targetId, after_data: { role: "customer", admin_access_removed: true } });
      return reply({ success: true, removed: true });
    }
    if (action === "permissions" || action === "active") {
      const targetId = String(body.user_id ?? "");
      if (!targetId || targetId === actorId) return reply({ error: "নিজের Admin access পরিবর্তন করা যাবে না।" }, 400);
      const { data: target, error: targetError } = await admin.from("profiles").select("role").eq("id", targetId).single();
      if (targetError || target?.role !== "admin") return reply({ error: "শুধু সাধারণ Admin অ্যাকাউন্ট পরিবর্তন করা যাবে।" }, 404);
      if (action === "permissions") {
        if (!body.permissions || typeof body.permissions !== "object" || Array.isArray(body.permissions)) return reply({ error: "Invalid permissions." }, 400);
        const clean = Object.fromEntries(permissionKeys.map((key) => [key, body.permissions[key] === true]));
        const { data: existingAccess } = await admin.from("admin_permissions").select("is_active").eq("user_id", targetId).maybeSingle();
        const { error } = await admin.from("admin_permissions").upsert({ user_id: targetId, permissions: clean, is_active: existingAccess?.is_active ?? true, updated_by: actorId }, { onConflict: "user_id" });
        if (error) throw error;
        await admin.from("admin_activity_logs").insert({ actor_id: actorId, actor_email: authData.user.email, action: "admin.permissions.update", entity_type: "admin", entity_id: targetId, after_data: clean });
        return reply({ success: true });
      }
      const active = body.is_active === true;
      const { data: currentAccess } = await admin.from("admin_permissions").select("permissions").eq("user_id", targetId).maybeSingle();
      const { error } = await admin.from("admin_permissions").upsert({ user_id: targetId, permissions: currentAccess?.permissions ?? defaults, is_active: active, updated_by: actorId }, { onConflict: "user_id" });
      if (error) throw error;
      await admin.from("admin_activity_logs").insert({ actor_id: actorId, actor_email: authData.user.email, action: active ? "admin.activate" : "admin.deactivate", entity_type: "admin", entity_id: targetId, after_data: { is_active: active } });
      return reply({ success: true, is_active: active });
    }
    return reply({ error: "Unknown action." }, 400);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error ?? "Unknown error");
    console.error("admin-management request failed", { message: detail, status: error?.status, code: error?.code });
    return reply({
      error: "অনুরোধটি সম্পন্ন করা যায়নি।",
      detail,
      code: "ADMIN_MANAGEMENT_FAILED",
    }, 500);
  }
});
