const assert = require("node:assert/strict");
const fs = require("node:fs");

const home = fs.readFileSync("index.html", "utf8");
assert.match(home, /<link rel="canonical" href="https:\/\/parts-market\.pages\.dev\/">/);
assert.match(home, /property="og:title"/);
assert.match(home, /property="og:description"/);
assert.match(home, /name="twitter:card"/);
assert.match(home, /fonts\.gstatic\.com/);
assert.match(home, /cdn\.jsdelivr\.net/);

const productHtml = fs.readFileSync("product.html", "utf8");
assert.match(productHtml, /product-share\.css/);
assert.match(productHtml, /product\.js\?v=free-growth-v1/);

const productJs = fs.readFileSync("product.js", "utf8");
assert.match(productJs, /navigator\.share/);
assert.match(productJs, /wa\.me\/\?text=/);
assert.match(productJs, /facebook\.com\/sharer\/sharer\.php/);
assert.match(productJs, /loading="lazy" decoding="async"/);
assert.match(productJs, /fetchpriority="high"/);

const productSeo = fs.readFileSync("product-seo.js", "utf8");
assert.match(productSeo, /twitter:card/);
assert.match(productSeo, /og:image/);
assert.match(productSeo, /twitter:image/);

const backup = fs.readFileSync(".github/workflows/backup.yml", "utf8");
assert.match(backup, /schedule:/);
assert.match(backup, /workflow_dispatch:/);
assert.match(backup, /BACKUP_ENCRYPTION_PASSPHRASE/);
assert.match(backup, /gpg --batch --yes --pinentry-mode loopback/);
assert.match(backup, /retention-days: 7/);
assert.doesNotMatch(backup, /SUPABASE_SERVICE_ROLE_KEY\s*:/);

console.log("SEO, product sharing, performance and backup contract checks passed.");
