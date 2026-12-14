// Dump the short English strings the runtime renders inside the assistant, so the page can
// translate the chrome it does not own. Development only.
//
//   node dev/chrome-strings.mjs [baseUrl]
import { Browser } from "./cdp.mjs";

const base = (process.argv[2] || "https://wasla-koshary.vercel.app").replace(/\/$/, "");
const browser = await Browser.launch({ width: 1280, height: 1000 });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  await browser.goto(`${base}/`);
  await pause(6000);
  const out = await browser.evaluate(`(() => {
    const root = document.querySelector("#agent-app") || document.body;
    const texts = new Set();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode.nodeValue.replace(/\\s+/g, " ").trim();
      if (text && text.length <= 60 && /[A-Za-z]/.test(text)) texts.add(text);
    }
    const placeholders = [...root.querySelectorAll("[placeholder]")].map((el) => el.getAttribute("placeholder"));
    const buttons = [...root.querySelectorAll("button")].map((el) => el.textContent.replace(/\\s+/g, " ").trim()).filter(Boolean);
    const aria = [...root.querySelectorAll("[aria-label]")].map((el) => el.getAttribute("aria-label")).filter(Boolean);
    return { texts: [...texts], placeholders: [...new Set(placeholders)], buttons: [...new Set(buttons)], aria: [...new Set(aria)] };
  })()`);
  console.log(JSON.stringify(out, null, 2));
} finally {
  await browser.close();
}
