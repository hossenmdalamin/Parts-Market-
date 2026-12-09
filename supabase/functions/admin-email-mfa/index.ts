import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@^9";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, "Content-Type": "application/json" },
});

function decodeClaims(token: string): Record<string, unknown> {
  try {
    const payload = token.split(".")[1];
    if (!payload) return {};
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")));
  } catch {
    return {};
  }
}
async function hashCode(userId: string, sessionId: string, code: string, pepper: string): Promise<string> {
  const input = new TextEncoder().encode(`${pepper}:${userId}:${sessionId}:${code}`);
  const digest = await crypto.subtle.digest("SHA-256", input);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
function makeCode(): string {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return String(values[0] % 1_000_000).padStart(6, "0");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEY");
    if (!serviceKey) return reply({ error: "Server admin key is not configured." }, 500);
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\\s+/i, "");
    if (!token || token === authHeader) return reply({ error: "Authentication required." }, 401);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) return reply({ error: "Invalid session." }, 401);
    const claims = decodeClaims(token);
    const sessionId = typeof claims.session_id === "string" ? claims.session_id : "";
    if (!sessionId) return reply({ error: "Session identifier is missing." }, 401);

    const { data: profile, error: profileError } = await admin.from("profiles").select("role").eq("id", authData.user.id).single();
    if (profileError || !["admin", "main_admin"].includes(profile?.role)) {
      return reply({ error: "Admin access required." }, 403);
    }
    if (!authData.user.email) return reply({ error: "Admin email address is unavailable." }, 400);

    const body = await req.json();
    const action = body?.action;
    const pepper = Deno.env.get("EMAIL_OTP_PEPPER");
    if (!pepper || pepper.length < 32) return reply({ error: "Email OTP server secret is not configured." }, 500);

    if (action === "send") {
      const smtpUser = Deno.env.get("GMAIL_SMTP_USER")?.trim();
      // Google displays App Passwords with spaces; remove them for SMTP authentication.
      const smtpPassword = Deno.env.get("GMAIL_SMTP_APP_PASSWORD")?.replace(/\\s+/g, "");
      if (!smtpUser || !smtpPassword) {
        return reply({ error: "Gmail SMTP configuration is missing. Set GMAIL_SMTP_USER and GMAIL_SMTP_APP_PASSWORD in Supabase Secrets." }, 503);
      }

      const code = makeCode();
      const codeHash = await hashCode(authData.user.id, sessionId, code, pepper);
      const { data: allowed, error: issueError } = await admin.rpc("issue_admin_email_otp", {
        p_user_id: authData.user.id, p_session_id: sessionId, p_code_hash: codeHash,
      });
      if (issueError) throw issueError;
      if (allowed !== true) return reply({ error: "নতুন OTP পাঠানোর আগে ৬০ সেকেন্ড অপেক্ষা করুন।" }, 429);

      const transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: { user: smtpUser, pass: smtpPassword },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
      });

      try {
        await transporter.sendMail({
          from: { name: "Parts Market Admin", address: smtpUser },
          to: authData.user.email,
          subject: "Parts Market Admin Verification Code",
          text: `আপনার Parts Market Admin OTP: ${code}\\nএই কোড ৫ মিনিটের মধ্যে ব্যবহার করুন। কাউকে কোডটি দেবেন না।`,
          html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#17202b"><h2>Parts Market Admin Verification</h2><p>আপনার লগইন যাচাইয়ের কোড:</p><div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:18px;background:#f2f4f7;border-radius:10px;text-align:center">${code}</div><p>কোডটি ৫ মিনিটের মধ্যে ব্যবহার করুন। কাউকে এই কোড দেবেন না।</p></div>`,
        });
      } catch (error) {
        const smtpError = error && typeof error === "object"
          ? error as { code?: unknown; responseCode?: unknown }
          : {};
        console.error("Gmail SMTP delivery failed", {
          code: typeof smtpError.code === "string" ? smtpError.code : "UNKNOWN",
          responseCode: typeof smtpError.responseCode === "number" ? smtpError.responseCode : null,
        });
        return reply({ error: "ইমেইল পাঠানো যায়নি। Gmail SMTP সেটআপ ও App Password পরীক্ষা করুন।" }, 502);
      } finally {
        transporter.close();
      }

      return reply({ success: true, expires_in_seconds: 300 });
    }

    if (action === "verify") {
      const code = String(body?.code ?? "").trim();
      if (!/^[0-9]{6}$/.test(code)) return reply({ error: "৬ সংখ্যার OTP লিখুন।" }, 400);
      const codeHash = await hashCode(authData.user.id, sessionId, code, pepper);
      const { data: verified, error: verifyError } = await admin.rpc("verify_admin_email_otp", {
        p_user_id: authData.user.id, p_session_id: sessionId, p_code_hash: codeHash,
      });
      if (verifyError) throw verifyError;
      if (verified !== true) return reply({ error: "OTP সঠিক নয়, মেয়াদ শেষ হয়েছে, অথবা চেষ্টা-সীমা পূর্ণ হয়েছে।" }, 400);
      return reply({ success: true, verified_for_seconds: 900 });
    }

    return reply({ error: "Unknown action." }, 400);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error ?? "Unknown error");
    console.error("admin-email-mfa failed", { message: detail });
    return reply({ error: "OTP অনুরোধটি সম্পন্ন করা যায়নি।" }, 500);
  }
});
