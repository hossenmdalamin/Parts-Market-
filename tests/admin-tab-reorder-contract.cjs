const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("admin.html", "utf8");
const js = fs.readFileSync("admin.js", "utf8");
const css = fs.readFileSync("admin.css", "utf8");
const migration = fs.readFileSync("supabase/migrations/20261204133000_admin_panel_tab_order.sql", "utf8");

assert.match(html, /id="tabReorderHint"[^>]*hidden/);
assert.match(html, /admin\.css\?v=[^"\s]+/, "admin.css must use a cache-busting version");
assert.match(html, /admin\.js\?v=[^"\s]+/, "admin.js must use a cache-busting version");
assert.match(js, /async function loadAdminTabOrder/);
assert.match(js, /from\('admin_panel_settings'\)\.select\('tab_order'\)/);
assert.match(js, /from\('admin_panel_settings'\)\.upsert/);
assert.match(js, /if\(!isMainAdmin\|\|!user\?\.id\)return/);
assert.match(js, /if\(!nav\|\|!isMainAdmin/);
assert.match(js, /touchstart/);
assert.match(js, /touchmove/);
assert.match(js, /dragstart/);
assert.match(js, /function currentAdminTabOrder/);
assert.match(js, /filter\(id=>byId\.has\(id\)\)/, "unknown tabs must be ignored safely");
assert.match(js, /buttons\.map\(button=>button\.dataset\.page\)\.filter\(id=>!order\.includes\(id\)\)/, "new tabs must be appended");
assert.match(js, /isMainAdmin=data\.role==='main_admin';window\.pmIsMainAdmin=isMainAdmin;await loadAdminTabOrder\(\)/);
assert.match(css, /#nav\.tab-reorder-enabled>button\.tab-dragging/);
assert.match(migration, /enable row level security/i);
assert.match(migration, /for select to authenticated/i);
assert.match(migration, /for insert to authenticated/i);
assert.match(migration, /for update to authenticated/i);
assert.match(migration, /public\.is_main_admin\(\)/i);
assert.match(migration, /auth\.jwt\(\)->>'aal'\)\s*=\s*'aal2'/i);
assert.doesNotMatch(migration, /for delete to authenticated/i);

console.log("Main Admin shared tab reorder contract checks passed.");
