const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const app = fs.readFileSync("app.js", "utf8");
const helpersStart = app.indexOf("function readStoredArray");
const helpersEnd = app.indexOf("\nlet appliedCoupon", helpersStart);
assert.notEqual(helpersStart, -1, "safe storage helpers must exist");
assert.notEqual(helpersEnd, -1, "safe storage helpers must precede app initialization");

function makeStorage(initial = {}, blocked = false) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem(key) {
      if (blocked) throw new Error("storage blocked");
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      if (blocked) throw new Error("storage blocked");
      values.set(key, String(value));
    },
    removeItem(key) {
      if (blocked) throw new Error("storage blocked");
      values.delete(key);
    }
  };
}

const localStorage = makeStorage({
  valid: JSON.stringify(["one", "two"]),
  malformed: "{not-json",
  wrongType: JSON.stringify({ cart: [] })
});
const sessionStorage = makeStorage({ direct: JSON.stringify([{ id: "p1", qty: 1 }]) });
const context = {
  localStorage,
  sessionStorage,
  console: { warn() {} },
  JSON
};
vm.runInNewContext(app.slice(helpersStart, helpersEnd), context);

assert.equal(JSON.stringify(vm.runInNewContext('readStoredArray("valid")', context)), '["one","two"]');
assert.equal(JSON.stringify(vm.runInNewContext('readStoredArray("direct", "session")', context)), '[{"id":"p1","qty":1}]');
assert.equal(JSON.stringify(vm.runInNewContext('readStoredArray("malformed")', context)), "[]");
assert.equal(localStorage.values.has("malformed"), false, "malformed JSON should be cleared");
assert.equal(JSON.stringify(vm.runInNewContext('readStoredArray("wrongType")', context)), "[]");
assert.equal(localStorage.values.has("wrongType"), false, "unexpected storage shapes should be cleared");

const blockedContext = {
  localStorage: makeStorage({}, true),
  sessionStorage: makeStorage({}, true),
  console: { warn() {} },
  JSON
};
vm.runInNewContext(app.slice(helpersStart, helpersEnd), blockedContext);
assert.equal(JSON.stringify(vm.runInNewContext('readStoredArray("cart")', blockedContext)), "[]");
assert.equal(vm.runInNewContext('writeStoredValue("cart", [])', blockedContext), false);

const resolver = fs.readFileSync("functions/api/resolve-tiktok.js", "utf8");
assert.match(resolver, /redirect:\s*"manual"/, "TikTok redirects must be validated manually");
assert.doesNotMatch(resolver, /redirect:\s*"follow"/, "automatic redirects must not bypass host validation");
assert.match(resolver, /if \(!isAllowed\(nextUrl\)\)/, "every redirect target must be allowlisted");
assert.match(resolver, /hop < 5/, "redirect loop must be bounded");
assert.ok(resolver.includes("!url.username && !url.password"), "TikTok URLs must not contain user credentials");
assert.ok(resolver.includes('!url.port || url.port === "443"'), "TikTok URLs must use the default HTTPS port");

const translations = fs.readFileSync("i18n.js", "utf8");
assert.ok(translations.includes("Products could not be loaded. Check your internet connection and try again."), "product loading error needs an English translation");
assert.match(translations, /"আবার চেষ্টা করুন":"Try Again"/);

const serviceWorker = fs.readFileSync("sw.js", "utf8");
assert.match(serviceWorker, /url\.pathname\.startsWith\("\/api\/"\)/, "API responses must bypass the service worker cache");
assert.match(serviceWorker, /const cached = await caches\.match\(request\)/, "static assets should be served from cache first");
assert.match(serviceWorker, /event\.waitUntil\(refresh/, "cached assets should refresh in the background");

const migration = fs.readFileSync("phase-1-security-hardening.sql", "utf8");
assert.match(migration, /ALTER FUNCTION %s SET search_path = %L/);
assert.ok(migration.includes("AS $$"), "SQL function bodies must use valid dollar-quoted delimiters");
assert.ok(migration.includes("DO $$"), "SQL DO block must use valid dollar-quoted delimiters");
assert.match(migration, /to_regprocedure\(function_signature\)/);

const config = fs.readFileSync("config.js", "utf8");
assert.equal(/SUPABASE_SERVICE_ROLE_KEY\s*[:=]/i.test(config), false, "service role secrets must never be shipped to the browser");


for (const file of ["_headers", "functions/_middleware.js", "worker.js"]) {
  const source = fs.readFileSync(file, "utf8");
  assert.ok(source.toLowerCase().includes("content-security-policy-report-only"),
    file + " must stage CSP in report-only mode");
  assert.ok(!source.includes("Content-Security-Policy:"),
    file + " must not enforce CSP before report-only monitoring");
}
for (const file of ["supabase/functions/Steadfast_integration/index.ts", "supabase/functions/admin-management/index.ts"]) {
  const source = fs.readFileSync(file, "utf8");
  assert.ok(!source.includes('"Access-Control-Allow-Origin": "*"'),
    file + " must not allow every origin");
  assert.ok(source.includes("https://parts-market.pages.dev"),
    file + " must allow the canonical Parts Market origin");
}

console.log("Phase 1 static security, CSP staging, CORS and storage checks passed.");


const middleware = fs.readFileSync("functions/_middleware.js", "utf8");
assert.match(middleware, /strict-transport-security/);
assert.match(middleware, /x-frame-options/);
assert.match(middleware, /permissions-policy/);
assert.match(middleware, /env\.API_RATE_LIMITER/);
assert.match(middleware, /429/);
assert.match(middleware, /cache-control.*no-store/);
assert.doesNotMatch(middleware, /error\.message|error\.stack/, "API middleware must not expose exception details");

const apiFallback = fs.readFileSync("functions/api/[[path]].js", "utf8");
assert.match(apiFallback, /status:\s*404/);
assert.match(apiFallback, /API endpoint not found/);
assert.match(apiFallback, /application\/json/);

const headersFile = fs.readFileSync("_headers", "utf8");
for (const header of ["X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Strict-Transport-Security"]) {
  assert.ok(headersFile.includes(header), "static responses must include " + header);
}

for (const file of ["functions/api/resolve-facebook.js", "functions/api/resolve-tiktok.js"]) {
  const source = fs.readFileSync(file, "utf8");
  assert.match(source, /cache-control": "no-store"/);
  assert.doesNotMatch(source, /detail:\s*String\(error|responseExcerpt|metaError/, "public API errors must not expose upstream details");
}
