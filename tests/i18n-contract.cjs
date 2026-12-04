const assert = require("node:assert/strict");
const fs = require("node:fs");

const i18n = fs.readFileSync("i18n.js", "utf8");
const pages = ["index.html", "product.html", "track.html", "admin.html"];

assert.match(i18n, /function replaceKnownPhrases\(value,target\)/);
assert.match(i18n, /result=replaceKnownPhrases\(raw,target\)/);
assert.match(i18n, /Object\.entries\(entries\)\.sort\(\(a,b\)=>b\[0\]\.length-a\[0\]\.length\)/, "phrase entries must be converted to iterable pairs and sorted longest-first");
assert.match(i18n, /window\.PartsMarketI18n=/);

for (const page of pages) {
  const html = fs.readFileSync(page, "utf8");
  assert.match(html, /i18n\.js\?v=strict-bilingual-v2/, `${page} must load the same cache-busted language engine`);
}

console.log("Bilingual phrase translation contract checks passed.");
