// Check demo mode as a stranger with no key meets it: fresh profile, page loads, the badge
// says what it is, the assistant answers, and the reply comes from the site's own endpoint.
//
//   node dev/demo-check.mjs [baseUrl] [outPrefix]
import { Browser } from "./cdp.mjs";

const base = (process.argv[2] || "http://127.0.0.1:8086").replace(/\/$/, "");
const prefix = process.argv[3] || "/tmp/demo";
const browser = await Browser.launch({ width: 1280, height: 1000 });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  await browser.goto(`${base}/`);
  await browser.evaluate(`(() => { localStorage.clear(); document.cookie = "nsweb_byok_profiles_v1=; path=/; max-age=0"; return true; })()`);
  await browser.goto(`${base}/`);
  await browser.waitFor(`!!document.querySelector("#agent-app.ns-composed-app")`, { timeoutMs: 25000 });
  await browser.waitFor(`!document.querySelector("#ns-send")?.disabled`, { timeoutMs: 25000 });
  const state = await browser.evaluate(`(() => {
    const badge = document.querySelector("#demo-badge");
    const wall = document.querySelector("#start-here");
    return {
      demoMode: document.documentElement.dataset.demoMode || "",
      badgeVisible: !!badge && !badge.hidden && badge.offsetHeight > 0,
      badgeText: badge ? badge.innerText.replace(/\\s+/g, " ").trim() : "",
      keyWallHidden: !wall || wall.offsetHeight === 0,
      router: (JSON.parse(localStorage.getItem("nsweb-byok-profiles-v1") || "{}").profiles || [{}])[0].router || "",
    };
  })()`);
  console.log("state", JSON.stringify(state, null, 2));

  await browser.evaluate(`(() => {
    const input = document.querySelector("#ns-input");
    input.focus();
    input.value = "إيه المكونات اللي في الكشري، وفيه جلوتين؟";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    document.querySelector("#ns-send").click();
    return true;
  })()`);
  await browser.waitFor(
    `(() => {
      const send = document.querySelector("#ns-send");
      const busy = document.querySelector("#agent-app .ns-turn-status");
      return (!send || !send.disabled) && !busy;
    })()`,
    { timeoutMs: 40000 },
  );
  await pause(800);
  const reply = await browser.evaluate(`(() => {
    const msgs = [...document.querySelectorAll("#ns-msgs > *")].map((node) => node.innerText.replace(/\\s+/g, " ").trim()).filter(Boolean);
    return { count: msgs.length, last: msgs[msgs.length - 1] || "" };
  })()`);
  console.log("reply", JSON.stringify(reply, null, 2));
  await browser.evaluate(`document.querySelector("#ns-msgs")?.scrollIntoView({ block: "center" })`);
  await pause(500);
  await browser.screenshot(`${prefix}-demo.png`);
  await browser.evaluate(`(() => {
    const input = document.querySelector("#ns-input");
    input.focus();
    input.value = "ضيف كشري وسط للسلة";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    document.querySelector("#ns-send").click();
    return true;
  })()`);
  await browser.waitFor(
    `(() => {
      const send = document.querySelector("#ns-send");
      const busy = document.querySelector("#agent-app .ns-turn-status");
      return (!send || !send.disabled) && !busy;
    })()`,
    { timeoutMs: 40000 },
  );
  await pause(1500);
  const cart = await browser.evaluate(`(() => {
    const texts = [...document.querySelectorAll("#ns-msgs > *")].map((n) => n.innerText.replace(/\\s+/g, " ").trim());
    const receipt = document.querySelector("#cart")?.innerText || "";
    return { last: texts[texts.length - 1] || "", cart: receipt.replace(/\\s+/g, " ").slice(0, 200) };
  })()`);
  console.log("cart", JSON.stringify(cart, null, 2));
  await browser.evaluate(`document.querySelector("#agent-app")?.scrollIntoView({ block: "start" })`);
  await pause(600);
  await browser.screenshot(`${prefix}-panel.png`);
  if (browser.consoleErrors.length) {
    console.log("console errors:", JSON.stringify(browser.consoleErrors.slice(0, 6), null, 2));
  }
  console.log("shot", `${prefix}-demo.png`, `${prefix}-panel.png`);
} finally {
  await browser.close();
}
