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
    const mobile = await browser.newPage({ viewport: { width: 375, height: 812 } });
    mobile.on("pageerror", error => failures.push("mobile storefront: " + error.message));
    const mobileResponse = await mobile.goto(base + "/", { waitUntil: "domcontentloaded", timeout: 30000 });
    assert.ok(mobileResponse && mobileResponse.ok(), "mobile storefront should load");
    const catalogue = mobile.locator("#mobileCatalogueOpen");
    assert.ok(await catalogue.isVisible(), "mobile Catalogue tab should be visible at 375px");
    const storefrontUrl = mobile.url();
    await catalogue.click();
    await mobile.waitForSelector("#pmCategoryDialog.is-open", { timeout: 10000 });
    assert.equal(await mobile.evaluate(() => history.state?.pmCategoryDialog), true, "opening category drawer should push a history entry");
    await mobile.goBack({ waitUntil: "domcontentloaded", timeout: 10000 });
    await mobile.waitForFunction(() => {
      const dialog = document.querySelector("#pmCategoryDialog");
      return !!dialog && dialog.hidden && !dialog.classList.contains("is-open");
    }, null, { timeout: 10000 });
    assert.equal(mobile.url(), storefrontUrl, "browser Back should remain on the storefront URL");
    await catalogue.click();
    await mobile.waitForSelector("#pmCategoryDialog.is-open", { timeout: 10000 });
    await mobile.locator("#pmCategoryBack").click();
    await mobile.waitForFunction(() => {
      const dialog = document.querySelector("#pmCategoryDialog");
      return !!dialog && dialog.hidden && !dialog.classList.contains("is-open");
    }, null, { timeout: 10000 });
    assert.equal(mobile.url(), storefrontUrl, "in-drawer Back should remain on the storefront URL");
    const account = mobile.locator("#mobileAccountOpen");
    assert.ok(await account.isVisible(), "mobile Account tab should be visible at 375px");
    await account.click();
    await mobile.waitForURL(url => url.pathname.endsWith("/admin.html"), { timeout: 15000 });
    assert.ok(await mobile.locator("#loginForm").isVisible(), "Account should open the full-page Admin Portal login form");
    assert.ok(await mobile.locator("#pmTurnstile").count(), "Admin Portal should include the configured Turnstile widget host");
    assert.ok(await mobile.locator("#adminModal").count().catch(() => 0) === 0, "Admin Portal route should not use the storefront admin modal");
    await mobile.close();

    assert.deepEqual(failures, [], "local pages should not throw uncaught JavaScript errors");
    console.log("PASS: storefront, product detail, tracking and admin pages loaded; 375px mobile category browser-Back/in-drawer-Back and Account-to-admin routing passed without uncaught browser errors.");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
