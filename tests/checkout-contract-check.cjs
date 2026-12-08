const assert = require("node:assert/strict");
const fs = require("node:fs");

const app = fs.readFileSync("app.js", "utf8");
const checkoutSql = fs.readFileSync("supabase/coupon-management.sql", "utf8");
const hardeningSql = fs.readFileSync("supabase/migrations/20261209120000_checkout_abuse_protection.sql", "utf8");

assert.match(app, /db\.rpc\(["']get_coupon_discount["'],\s*\{\s*p_coupon_code:/,
  "checkout must validate coupons through the named coupon RPC");
assert.match(app, /db\.rpc\(["']place_order["'],\s*payload\)/,
  "checkout must submit through place_order RPC");

const payloadStart = app.indexOf("const payload = {");
assert.notEqual(payloadStart, -1, "checkout RPC payload must be defined");
const payloadEnd = app.indexOf("\n  };", payloadStart);
assert.notEqual(payloadEnd, -1, "checkout RPC payload must close");
const payload = app.slice(payloadStart, payloadEnd);
for (const key of [
  "p_customer_name", "p_phone", "p_address", "p_note",
  "p_items", "p_delivery_area", "p_delivery_fee",
  "p_payment_last3", "p_coupon_code"
]) {
  assert.match(payload, new RegExp("\\b" + key + "\\s*:"),
    "checkout payload must include " + key);
}

const signature = checkoutSql.match(/CREATE OR REPLACE FUNCTION public\.place_order\(([\s\S]*?)\)\s*RETURNS/i);
assert.ok(signature, "checkout SQL must define the 9-argument place_order RPC");
for (const key of [
  "p_address", "p_coupon_code", "p_customer_name", "p_delivery_area",
  "p_delivery_fee", "p_items", "p_note", "p_payment_last3", "p_phone"
]) {
  assert.match(signature[1], new RegExp("\\b" + key + "\\s+"),
    "SQL place_order signature must include " + key);
}

assert.match(checkoutSql, /p_payment_last3[\s\S]*?!~ '\^\[0-9\]\{3\}\$'/,
  "SQL must validate the final three transaction digits");
assert.match(checkoutSql, /expected_delivery_fee[\s\S]*?p_delivery_fee IS DISTINCT FROM expected_delivery_fee/,
  "SQL must reject client-tampered delivery fees");
assert.match(checkoutSql, /SELECT \* INTO prod[\s\S]*?FOR UPDATE/,
  "SQL must lock product rows during checkout");
assert.match(checkoutSql, /IF prod\.stock < qty THEN/,
  "SQL must reject quantities exceeding stock");
assert.match(checkoutSql, /order_subtotal := order_subtotal \+ prod\.price \* qty/,
  "SQL must calculate subtotal from database prices");
assert.match(checkoutSql, /UPDATE public\.products\s+SET stock = stock - qty/,
  "SQL must decrement stock inside the order transaction");
assert.match(checkoutSql, /UPDATE public\.coupons[\s\S]*?used_count = used_count \+ 1/,
  "SQL must reserve coupon usage atomically");
assert.match(checkoutSql, /INSERT INTO public\.orders[\s\S]*?INSERT INTO public\.order_items/,
  "SQL must persist the order and its line items");


assert.ok(app.includes("!/^01[3-9]\\d{8}$/.test(customer.phone)"), "checkout must validate Bangladesh mobile numbers");
assert.ok(hardeningSql.includes("coalesce(p_phone, '') !~ '^01[3-9][0-9]{8}"), "database RPC must independently validate Bangladesh mobile numbers");
"), "database RPC must independently validate Bangladesh mobile numbers");
assert.ok(hardeningSql.includes("consume_checkout_rate_limit('phone:' || p_phone, 1, 60)"), "database RPC must rate-limit repeat orders by phone");
assert.ok(hardeningSql.includes("phone_orders_24h >= 5"), "database RPC must cap orders per phone over 24 hours");
assert.ok(hardeningSql.includes("consume_checkout_rate_limit('ip:' || client_ip, 20, 600)"), "database RPC should rate-limit by trusted client IP when available");

console.log("Checkout RPC contract and abuse-protection checks passed. No live order or stock was changed.");
