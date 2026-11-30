import assert from "node:assert/strict";

const apiUrl = (process.env.API_URL || process.env.SUPABASE_URL || "").replace(/\/$/, "");
const serviceKey = process.env.SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.PM_LOCAL_ADMIN_EMAIL;
const password = process.env.PM_LOCAL_ADMIN_PASSWORD;
const role = process.env.PM_LOCAL_ADMIN_ROLE || "main_admin";

assert.ok(apiUrl, "Set API_URL from supabase status -o env");
assert.ok(serviceKey, "Set SERVICE_ROLE_KEY from supabase status -o env");
assert.ok(email, "Set PM_LOCAL_ADMIN_EMAIL");
assert.ok(password && password.length >= 12, "Set PM_LOCAL_ADMIN_PASSWORD (at least 12 characters)");
assert.ok(["admin", "main_admin"].includes(role), "Role must be admin or main_admin");
const apiHost = new URL(apiUrl).hostname.toLowerCase();
const privateHost = /^10\\./.test(apiHost) || /^192\\.168\\./.test(apiHost) ||
  /^172\\.(1[6-9]|2\\d|3[01])\\./.test(apiHost);
assert.ok(["localhost", "127.0.0.1", "::1"].includes(apiHost) || privateHost,
  "Safety stop: local admin bootstrap refuses non-local/private Supabase URLs");

async function call(path, method, body) {
  const response = await fetch(apiUrl + path, {
    method,
    headers: {
      apikey: serviceKey,
      Authorization: "Bearer " + serviceKey,
      "Content-Type": "application/json",
      Prefer: "return=representation,resolution=merge-duplicates"
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!response.ok) throw new Error(method + " " + path + " failed (" + response.status + "): " + raw);
  return data;
}

const created = await call("/auth/v1/admin/users", "POST", {
  email, password, email_confirm: true
});
const userId = created.user?.id || created.id;
assert.ok(userId, "Supabase Auth did not return a user ID");

await call("/rest/v1/profiles?on_conflict=id", "POST", [{ id: userId, role }]);
console.log("Local admin account created:");
console.log("Email:", email);
console.log("Role:", role);
console.log("User ID:", userId);
console.log("This account exists only in the local Supabase instance.");
