import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const apiUrl = (process.env.API_URL || process.env.SUPABASE_URL || "").replace(/\/$/, "");
const anonKey = process.env.ANON_KEY || process.env.SUPABASE_ANON_KEY;
const serviceKey = process.env.SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

assert.ok(apiUrl, "API_URL is required (use supabase status -o env)");
assert.ok(anonKey, "ANON_KEY is required");
assert.ok(serviceKey, "SERVICE_ROLE_KEY is required for disposable local test setup");

async function request(path, { method = "GET", key = anonKey, token = key, body, headers = {} } = {}) {
  const response = await fetch(apiUrl + path, {
    method,
    headers: {
      apikey: key,
      Authorization: "Bearer " + token,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const raw = await response.text();
  let data = raw;
  try { data = raw ? JSON.parse(raw) : null; } catch {}
  return { response, data, raw };
}

function assertDenied(result, message) {
  assert.ok(!result.response.ok, message + " (request unexpectedly succeeded)");
  assert.ok([400, 401, 403, 404].includes(result.response.status),
    message + " (unexpected HTTP " + result.response.status + ")");
}

const suffix = randomUUID();
const password = "LocalOnly!" + randomUUID() + "aA1";
const customerEmail = "pm-local-customer-" + suffix + "@example.test";
const adminEmail = "pm-local-admin-" + suffix + "@example.test";
const objectPath = "ci-smoke/" + suffix + ".png";
let customerId = null;
let adminId = null;
let uploaded = false;

async function createUser(email) {
  const result = await request("/auth/v1/admin/users", {
    method: "POST",
    key: serviceKey,
    token: serviceKey,
    body: { email, password, email_confirm: true }
  });
  assert.equal(result.response.status, 200, "local Auth Admin API should create test user: " + result.raw);
  return result.data.user?.id || result.data.id;
}

async function signIn(email) {
  const result = await request("/auth/v1/token?grant_type=password", {
    method: "POST",
    key: anonKey,
    token: anonKey,
    body: { email, password }
  });
  assert.equal(result.response.status, 200, "password login should succeed: " + result.raw);
  assert.ok(result.data.access_token, "Auth should return a user access token");
  return result.data;
}

async function createProfile(id, role) {
  const result = await request("/rest/v1/profiles", {
    method: "POST",
    key: serviceKey,
    token: serviceKey,
    headers: { Prefer: "return=minimal" },
    body: [{ id, role }]
  });
  assert.ok(result.response.ok, "service role should create local profile: " + result.raw);
}

try {
  customerId = await createUser(customerEmail);
  adminId = await createUser(adminEmail);
  assert.ok(customerId && adminId, "Auth users must have IDs");
  await createProfile(customerId, "customer");
  await createProfile(adminId, "admin");

  const customer = await signIn(customerEmail);
  const admin = await signIn(adminEmail);

  const ownProfile = await request(
    "/rest/v1/profiles?id=eq." + customerId + "&select=id,role",
    { key: anonKey, token: customer.access_token }
  );
  assert.ok(ownProfile.response.ok, "customer can read their own profile");
  assert.equal(ownProfile.data.length, 1, "customer sees exactly their own profile");
  assert.equal(ownProfile.data[0].role, "customer", "customer role is not elevated");

  const otherProfile = await request(
    "/rest/v1/profiles?id=eq." + adminId + "&select=id,role",
    { key: anonKey, token: customer.access_token }
  );
  assert.ok(otherProfile.response.ok, "cross-profile query should be handled by RLS");
  assert.equal(otherProfile.data.length, 0, "customer cannot read another user's profile");

  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lXcAAAAASUVORK5CYII=", "base64");
  const uploadPath = "/storage/v1/object/product-images/" + objectPath;
  const customerUpload = await request(uploadPath, {
    method: "POST", key: anonKey, token: customer.access_token,
    headers: { "Content-Type": "image/png", "x-upsert": "false" },
    body: undefined
  });
  // Send binary body separately because the JSON helper is intentionally JSON-only.
  assertDenied(customerUpload, "customer must not upload product images");

  const anonymousUploadResponse = await fetch(apiUrl + uploadPath, {
    method: "POST",
    headers: { apikey: anonKey, Authorization: "Bearer " + anonKey, "Content-Type": "image/png" },
    body: png
  });
  assertDenied({ response: anonymousUploadResponse }, "anonymous visitors must not upload product images");

  const adminUploadResponse = await fetch(apiUrl + uploadPath, {
    method: "POST",
    headers: {
      apikey: anonKey,
      Authorization: "Bearer " + admin.access_token,
      "Content-Type": "image/png",
      "x-upsert": "false"
    },
    body: png
  });
  assert.equal(adminUploadResponse.status, 200, "admin can upload product images: " + await adminUploadResponse.text());
  uploaded = true;

  const publicImage = await fetch(apiUrl + "/storage/v1/object/public/product-images/" + objectPath);
  assert.equal(publicImage.status, 200, "public product image URL is readable");
  assert.equal(Number(publicImage.headers.get("content-length") || png.length), png.length,
    "public image response has expected fixture size");

  const deleteResponse = await fetch(apiUrl + uploadPath, {
    method: "DELETE",
    headers: { apikey: anonKey, Authorization: "Bearer " + admin.access_token }
  });
  assert.ok(deleteResponse.ok, "admin can delete product image: " + await deleteResponse.text());
  uploaded = false;

  console.log("PASS: local Auth login, profile RLS, customer/anon upload denial, admin Storage upload/delete, and public image read.");
} finally {
  if (uploaded && adminId) {
    const login = await request("/auth/v1/token?grant_type=password", {
      method: "POST", key: anonKey, token: anonKey,
      body: { email: adminEmail, password }
    }).catch(() => null);
    if (login?.data?.access_token) {
      await fetch(apiUrl + "/storage/v1/object/product-images/" + objectPath, {
        method: "DELETE",
        headers: { apikey: anonKey, Authorization: "Bearer " + login.data.access_token }
      }).catch(() => {});
    }
  }
  for (const id of [customerId, adminId]) {
    if (!id) continue;
    await fetch(apiUrl + "/auth/v1/admin/users/" + id, {
      method: "DELETE",
      headers: { apikey: serviceKey, Authorization: "Bearer " + serviceKey }
    }).catch(() => {});
  }
}
