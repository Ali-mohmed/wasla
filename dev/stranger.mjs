// Walk the page as a stranger would: fill the order form, press the button, and capture
// what the page shows. Signed out, no model key, nothing but the page's own JavaScript.
//
//   node dev/stranger.mjs [baseUrl] [outPrefix]
import { Browser } from "./cdp.mjs";

const base = (process.argv[2] || "http://127.0.0.1:8083").replace(/\/$/, "");
const prefix = process.argv[3] || "/tmp/stranger";
const browser = await Browser.launch({ width: 1280, height: 1000 });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  await browser.goto(`${base}/`);
  await pause(1500);
  await browser.screenshot(`${prefix}-before.png`);
  const filled = await browser.evaluate(`(() => {
    const set = (sel, value) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      el.value = value;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    };
    const added = document.querySelector('[data-add="koshary-medium"], #menu button');
    if (added) added.click();
    set("#f-name", "زائر");
    set("#f-phone", "01000000000");
    set("#f-fulfillment", "pickup");
    return {
      add: !!added,
      name: !!document.querySelector("#f-name"),
      phone: !!document.querySelector("#f-phone"),
      button: document.querySelector("#place-order")?.textContent.trim() || "",
      cartLines: document.querySelectorAll("#cart-list li").length,
    };
  })()`);
  console.log("filled", JSON.stringify(filled));
  await pause(600);
  const requests = [];
  await browser.evaluate(`(() => {
    window.__requests = [];
    const open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url) { window.__requests.push(method + " " + url); return open.apply(this, arguments); };
    const origFetch = window.fetch;
    window.fetch = function (url) { window.__requests.push("fetch " + url); return origFetch.apply(this, arguments); };
    const submit = document.querySelector("#place-order");
    if (submit) submit.click();
    return true;
  })()`);
  await pause(1200);
  const after = await browser.evaluate(`(() => {
    const box = document.querySelector("#receipt");
    return {
      receiptShown: !!box && !box.hidden,
      receiptText: box ? box.innerText.replace(/\\s+/g, " ").slice(0, 400) : "",
      requests: window.__requests || [],
      formStillFilled: document.querySelector("#f-name")?.value || "",
    };
  })()`);
  console.log("after", JSON.stringify(after, null, 2));
  await browser.evaluate(`document.querySelector("#receipt")?.scrollIntoView({ block: "center" })`);
  await pause(400);
  await browser.screenshot(`${prefix}-after.png`);
  console.log("shots", `${prefix}-before.png`, `${prefix}-after.png`);
} finally {
  await browser.close();
}
