const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const i18n = fs.readFileSync("i18n.js", "utf8");
const pages = ["index.html", "product.html", "track.html", "admin.html"];

for (const page of pages) {
  const html = fs.readFileSync(page, "utf8");
  assert.match(html, /lang="bn-BD"/, page + " must declare the Bangladesh Bengali locale");
  assert.match(html, /i18n\.js\?v=bilingual-stable-v3/, page + " must load the same language-engine version");
}

const sw = fs.readFileSync("sw.js", "utf8");
assert.match(sw, /parts-market-pwa-compact-mobile-demo2-v1/);
assert.match(sw, /i18n\.js\?v=bilingual-stable-v3/);
assert.match(sw, /language\.css/);
assert.match(sw, /image-optimizer\.js\?v=image-opt-v1/);

function makeParent(skip) {
  return {
    nodeType: 1,
    closest(selector) {
      return skip && selector.includes("[data-no-translate]") ? this : null;
    }
  };
}

const sourceText = {
  nodeType: 3,
  nodeValue: "হোমপেজে ফিরে যান",
  parentElement: makeParent(false)
};
const productDataText = {
  nodeType: 3,
  nodeValue: "Brake",
  parentElement: makeParent(true)
};

const attributes = new Map([["placeholder", "খুঁজুন"]]);
const placeholderElement = {
  nodeType: 1,
  closest() { return null; },
  hasAttribute(name) { return attributes.has(name); },
  getAttribute(name) { return attributes.get(name); },
  setAttribute(name, value) { attributes.set(name, value); },
  querySelectorAll() { return []; }
};

const body = {
  nodeType: 1,
  closest() { return null; },
  querySelectorAll() { return [placeholderElement]; }
};
const document = {
  readyState: "loading",
  body,
  documentElement: { lang: "bn-BD", dataset: {} },
  addEventListener() {},
  getElementById() { return null; },
  querySelector() { return null; },
  createTreeWalker(root, show, filter) {
    const candidates = [sourceText, productDataText];
    const accepted = candidates.filter(node => filter.acceptNode(node) === 1);
    let index = 0;
    return {
      currentNode: null,
      nextNode() {
        if (index >= accepted.length) return false;
        this.currentNode = accepted[index++];
        return true;
      }
    };
  }
};
const storage = new Map();
const window = { dispatchEvent() {} };
const context = {
  window,
  document,
  localStorage: {
    getItem(key) { return storage.get(key) || null; },
    setItem(key, value) { storage.set(key, value); }
  },
  NodeFilter: { SHOW_TEXT: 4, FILTER_REJECT: 2, FILTER_ACCEPT: 1 },
  CustomEvent: function CustomEvent(type, options) { this.type = type; this.detail = options.detail; },
  MutationObserver: class MutationObserver { observe() {} disconnect() {} },
  queueMicrotask,
  console: { warn() {} }
};

vm.runInNewContext(i18n, context, { filename: "i18n.js" });
const api = window.PartsMarketI18n;
assert.ok(api, "The language API must be exposed before DOMContentLoaded");

api.setLanguage("en");
assert.equal(sourceText.nodeValue, "Back to Home", "Bengali UI text must translate to English");
assert.equal(attributes.get("placeholder"), "Search", "Translatable attributes must switch to English");
assert.equal(productDataText.nodeValue, "Brake", "User product data must remain unchanged");

api.setLanguage("bn");
assert.equal(sourceText.nodeValue, "হোমপেজে ফিরে যান", "Switching back must restore the exact original text");
assert.equal(attributes.get("placeholder"), "খুঁজুন", "Attributes must restore their exact original values");

assert.equal(api.t("Pending"), "অপেক্ষমাণ", "Order statuses must translate into Bengali");
assert.equal(api.t("Shipped"), "পাঠানো হয়েছে");
assert.equal(api.t("Delivered"), "ডেলিভারি সম্পন্ন");
assert.equal(api.t("Cancelled"), "বাতিল");
assert.equal(api.t("All rights reserved."), "সর্বস্বত্ব সংরক্ষিত।");
assert.equal(api.t("Categories"), "ক্যাটাগরি");
assert.ok(!api.t("Small").includes("সব"), "The English word Small must not be corrupted by a match for All");
assert.ok(!api.t("small-print").includes("small-সব"), "Substring matches must not alter a larger token");

api.setLanguage("en");
assert.equal(api.t("অপেক্ষমাণ"), "Pending", "Order statuses must translate into English");
assert.equal(api.t("View বিস্তারিত →"), "View Details →", "Mixed-language UI phrases must translate");

sourceText.nodeValue = "লগইন";
api.refresh();
assert.equal(sourceText.nodeValue, "Login", "New dynamic source text must be translated from its new original");
api.setLanguage("bn");
assert.equal(sourceText.nodeValue, "লগইন", "Dynamic text must restore its original value after switching back");

attributes.set("placeholder", "সেভ");
api.setLanguage("en");
api.refresh();
assert.equal(attributes.get("placeholder"), "Save", "Updated attributes must be translated from their new source");
api.setLanguage("bn");
assert.equal(attributes.get("placeholder"), "সেভ", "Updated attributes must restore their new original");

console.log("Bilingual language engine contract checks passed.");