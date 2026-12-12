const fs=require("node:fs");
const assert=require("node:assert/strict");
const index=fs.readFileSync("index.html","utf8");
const app=fs.readFileSync("app.js","utf8");
const css=fs.readFileSync("styles.css","utf8");
const sw=fs.readFileSync("sw.js","utf8");

for(const id of ["whatsappContactLink","callContactLink","socialLinks","mobileHomeOpen","mobileCatalogueOpen","mobileSearchOpen","mobileCartOpen","mobileAccountOpen"]){
  assert.equal((index.match(new RegExp('id="'+id+'"',"g"))||[]).length,1,`Expected one #${id} in index.html.`);
}
for(const id of ["pmCategoryOpen","pmCategoryDialog"]){
  assert.equal((app.match(new RegExp('id="'+id+'"',"g"))||[]).length,1,`Expected one dynamically-rendered #${id} in app.js.`);
}
assert.match(index,/class="top-contact-strip"[\s\S]*?class="contact-action-links"/);
assert.match(index,/class="pm-mobile-bottom-nav"/);
assert.match(app,/class="pm-category-quick-nav"/);
assert.match(app,/data-quick-category/);
assert.match(app,/data-open-categories/);
assert.match(app,/const quickNav=\$\("pmCategoryQuickNav"\)/);
assert.match(app,/getCategoryDescendants\(activeCategory\)/);
assert.match(app,/pm-category-dialog/);
assert.match(css,/\.hero\.hero-premium/);
assert.match(css,/\.pm-category-quick-nav/);
assert.match(css,/\.top-contact-strip\{[\s\S]*?position:fixed/);
assert.match(css,/grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
assert.match(css,/env\(safe-area-inset-bottom/);
assert.match(css,/\.pm-mobile-bottom-nav/);
assert.match(css,/\.product-image\{height:clamp\(132px,40vw,156px\)/);\nassert.match(css,/Mobile search and bike-filter overflow fix/);\nassert.match(css,/flex:0 0 58px/);\nassert.match(css,/grid-template-columns: minmax\(0, 1fr\) max-content/);\nassert.match(css,/overflow: visible/);\nassert.match(index,/placeholder="পার্টস বা বাইক মডেল খুঁজুন\.\.\."/);
assert.match(sw,/parts-market-pwa-compact-mobile-demo2-v2/);
assert.match(index,/styles\.css\?v=compact-mobile-demo2-v2/);
assert.match(index,/app\.js\?v=compact-mobile-demo2-v1/);
console.log("PASS: compact mobile header, mini hero, horizontal category quick-nav, preserved category drawer, floating contacts, bottom navigation, safe-area spacing and versioned PWA assets.");
