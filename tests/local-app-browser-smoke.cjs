const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const base = process.env.LOCAL_SITE_URL || "http://127.0.0.1:4173";
  const failures = [];
  try {
    for (const route of ["/", "/product.html?id=10000000-0000-4000-8000-000000000001", "/track.html", "/admin.html"]) {
      const page = await browser.newPage();
      page.on("pageerror", error => failures.push(route + ": " + error.message));
      const response = await page.goto(base + route, { waitUntil: "domcontentloaded", timeout: 30000 });
      assert.ok(response && response.ok(), route + " should load successfully");
      await page.waitForTimeout(1200);
      const title = await page.title();
      assert.ok(title.toLowerCase().includes("parts market"), route + " should have the Parts Market title");
      await page.close();
    }
    assert.deepEqual(failures, [], "local pages should not throw uncaught JavaScript errors");
    console.log("PASS: storefront, product detail, order tracking, and admin pages loaded without uncaught browser errors.");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
