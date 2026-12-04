import assert from "node:assert/strict";
import { randomUUID, createHmac } from "node:crypto";

const apiUrl = (process.env.API_URL || process.env.SUPABASE_URL || "").replace(/\/$/, "");
const anonKey = process.env.ANON_KEY || process.env.SUPABASE_ANON_KEY;
const serviceKey = process.env.SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

assert.ok(apiUrl, "API_URL is required (use supabase status -o env)");
assert.ok(anonKey, "ANON_KEY is required");
assert.ok(serviceKey, "SERVICE_ROLE_KEY is required for disposable local test setup");
const apiHost = new URL(apiUrl).hostname.toLowerCase();
const privateHost = /^10\./.test(apiHost) || /^192\.168\./.test(apiHost) ||
  /^172\.(1[6-9]|2\d|3[01])\./.test(apiHost);
assert.ok(["localhost", "127.0.0.1", "::1"].includes(apiHost) || privateHost,
  "Safety stop: this test only runs against a local/private Supabase URL, never production");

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
let fixtureOrderId = null;
const fixtureProductId = "10000000-0000-4000-8000-000000000001";
let originalFixturePrice = null;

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

function decodeBase32(value) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const char of value.toUpperCase().replace(/=+$/, "")) {
    const index = alphabet.indexOf(char);
    assert.notEqual(index, -1, "TOTP secret must be valid Base32");
    bits += index.toString(2).padStart(5, "0");
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

function totp(secret) {
  const counter = BigInt(Math.floor(Date.now() / 1000 / 30));
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(counter);
  const digest = createHmac("sha1", decodeBase32(secret)).update(message).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary = digest.readUInt32BE(offset) & 0x7fffffff;
  return String(binary % 1000000).padStart(6, "0");
}

async function signIn(email, requireMfa = false) {
  const result = await request("/auth/v1/token?grant_type=password", {
    method: "POST",
    key: anonKey,
    token: anonKey,
    body: { email, password }
  });
  assert.equal(result.response.status, 200, "password login should succeed: " + result.raw);
  assert.ok(result.data.access_token, "Auth should return a user access token");
  if (!requireMfa) return result.data;

  const enrolled = await request("/auth/v1/factors", {
    method: "POST",
    key: anonKey,
    token: result.data.access_token,
    body: { factor_type: "totp", friendly_name: "Local CI smoke test" }
  });
  assert.equal(enrolled.response.status, 200, "local admin should enroll a disposable TOTP factor: " + enrolled.raw);
  const factorId = enrolled.data.id;
  const secret = enrolled.data.totp?.secret;
  assert.ok(factorId && secret, "TOTP enrollment should return factor ID and secret");

  const challenge = await request("/auth/v1/factors/" + factorId + "/challenge", {
    method: "POST",
    key: anonKey,
    token: result.data.access_token,
    body: {}
  });
  assert.ok(challenge.response.ok, "local admin should create an MFA challenge: " + challenge.raw);

  const verified = await request("/auth/v1/factors/" + factorId + "/verify", {
    method: "POST",
    key: anonKey,
    token: result.data.access_token,
    body: { challenge_id: challenge.data.id, code: totp(secret) }
  });
  assert.ok(verified.response.ok, "local admin should verify its TOTP factor: " + verified.raw);
  assert.ok(verified.data.access_token, "MFA verification should return an AAL2 access token");
  return verified.data;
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

  // New RBAC requires an explicit active permission row for every ordinary admin.
  // Model the least-privilege permissions assigned by the Main Admin invite flow.
  if (role === "admin") {
    const access = await request("/rest/v1/admin_permissions", {
      method: "POST",
      key: serviceKey,
      token: serviceKey,
      headers: { Prefer: "return=minimal" },
      body: [{
        user_id: id,
        is_active: true,
        permissions: {
          "dashboard.view": true,
          "orders.view": true,
          "products.view": true,
          "products.create": true,
          "products.edit": true
        }
      }]
    });
    assert.ok(access.response.ok, "service role should grant explicit local admin permissions: " + access.raw);
  }
}

try {
  customerId = await createUser(customerEmail);
  adminId = await createUser(adminEmail);
  assert.ok(customerId && adminId, "Auth users must have IDs");
  await createProfile(customerId, "customer");
  await createProfile(adminId, "admin");

  const fixtureOrder = await request("/rest/v1/orders", {
    method: "POST", key: serviceKey, token: serviceKey,
    headers: { Prefer: "return=representation" },
    body: [{ customer_name: "Local RLS Fixture", phone: "01700000000", address: "Local test address" }]
  });
  assert.equal(fixtureOrder.response.status, 201, "service role should create disposable RLS fixture order: " + fixtureOrder.raw);
  fixtureOrderId = fixtureOrder.data[0].id;

  const fixtureProduct = await request(
    "/rest/v1/products?id=eq." + fixtureProductId + "&select=id,price",
    { key: anonKey, token: anonKey }
  );
  assert.equal(fixtureProduct.data.length, 1, "local seed product should exist for RLS test");
  originalFixturePrice = fixtureProduct.data[0].price;

  const customer = await signIn(customerEmail);
  const admin = await signIn(adminEmail, true);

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

  const customerOrders = await request(
    "/rest/v1/orders?id=eq." + fixtureOrderId + "&select=id",
    { key: anonKey, token: customer.access_token }
  );
  assert.ok(customerOrders.response.ok, "customer order query should be handled by RLS");
  assert.equal(customerOrders.data.length, 0, "customer cannot read admin order records");

  const adminOrders = await request(
    "/rest/v1/orders?id=eq." + fixtureOrderId + "&select=id",
    { key: anonKey, token: admin.access_token }
  );
  assert.ok(adminOrders.response.ok, "admin order query should succeed");
  assert.equal(adminOrders.data.length, 1, "admin can read order records");

  const customerProductUpdate = await request(
    "/rest/v1/products?id=eq." + fixtureProductId,
    { method: "PATCH", key: anonKey, token: customer.access_token,
      headers: { Prefer: "return=representation" }, body: { price: 1 } }
  );
  assert.ok(customerProductUpdate.response.ok, "customer update query should be handled by RLS");
  const unchangedProduct = await request(
    "/rest/v1/products?id=eq." + fixtureProductId + "&select=price",
    { key: anonKey, token: anonKey }
  );
  assert.equal(Number(unchangedProduct.data[0].price), Number(originalFixturePrice),
    "customer cannot change product prices");

  const adminProductUpdate = await request(
    "/rest/v1/products?id=eq." + fixtureProductId,
    { method: "PATCH", key: anonKey, token: admin.access_token,
      headers: { Prefer: "return=representation" }, body: { price: Number(originalFixturePrice) + 1 } }
  );
  assert.ok(adminProductUpdate.response.ok, "admin can update local product records");
  assert.equal(adminProductUpdate.data.length, 1, "admin product update affects the fixture row");

  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lXcAAAAASUVORK5CYII=", "base64");
  const uploadPath = "/storage/v1/object/product-images/" + objectPath;
  const customerUploadResponse = await fetch(apiUrl + uploadPath, {
    method: "POST",
    headers: {
      apikey: anonKey,
      Authorization: "Bearer " + customer.access_token,
      "Content-Type": "image/png",
      "x-upsert": "false"
    },
    body: png
  });
  assertDenied({ response: customerUploadResponse }, "customer must not upload product images");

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

  console.log("PASS: local Auth login, profile/order/product RLS, customer/anon upload denial, admin Storage upload/delete, and public image read.");
} finally {
  if (originalFixturePrice !== null) {
    await request("/rest/v1/products?id=eq." + fixtureProductId, {
      method: "PATCH", key: serviceKey, token: serviceKey,
      headers: { Prefer: "return=minimal" }, body: { price: originalFixturePrice }
    }).catch(() => {});
  }
  if (fixtureOrderId !== null) {
    await request("/rest/v1/orders?id=eq." + fixtureOrderId, {
      method: "DELETE", key: serviceKey, token: serviceKey
    }).catch(() => {});
  }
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
