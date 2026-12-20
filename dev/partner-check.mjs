// Check the partner step in demo mode on the live site: ask about the sweets shop, approve the
// consent card, and confirm the sweets answer comes back with its own prices.
//
//   node dev/partner-check.mjs [baseUrl] [outPrefix]
import { Browser } from "./cdp.mjs";

const base = (process.argv[2] || "https://wasla-koshary.vercel.app").replace(/\/$/, "");
const prefix = process.argv[3] || "/tmp/partner";
const browser = await Browser.launch({ width: 1280, height: 1000 });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  await browser.goto(`${base}/`);
  await browser.evaluate(`(() => { localStorage.clear(); return true; })()`);
  await browser.goto(`${base}/`);
  await browser.waitFor(`!!document.querySelector("#agent-app.ns-composed-app")`, { timeoutMs: 30000 });
  await browser.waitFor(`!document.querySelector("#ns-send")?.disabled`, { timeoutMs: 30000 });
  await browser.evaluate(`(() => {
    const input = document.querySelector("#ns-input");
    input.focus();
    input.value = "إيه الحلويات المتاحة النهاردة عند حلواني النيل؟";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    document.querySelector("#ns-send").click();
    return true;
  })()`);
  await browser.waitFor(`!!document.querySelector("#ns-msgs .ns-consent-actions")`, { timeoutMs: 40000 });
  const card = await browser.evaluate(`(() => {
    const card = document.querySelector("#ns-msgs .ns-consent-actions")?.closest("div");
    return card ? card.innerText.replace(/\\s+/g, " ").slice(0, 240) : "";
  })()`);
  console.log("consent card:", card);
  await browser.evaluate(`(() => {
    const buttons = [...document.querySelectorAll("#ns-msgs .ns-consent-actions button")];
    const allow = buttons.find((b) => /^\\s*allow/i.test(b.textContent)) || buttons[0];
    allow.click();
    return true;
  })()`);
  await browser.waitFor(
    `(() => {
      const send = document.querySelector("#ns-send");
      const busy = document.querySelector("#agent-app .ns-turn-status");
      return (!send || !send.disabled) && !busy;
    })()`,
    { timeoutMs: 45000 },
  );
  await pause(1500);
  const reply = await browser.evaluate(`(() => {
    const texts = [...document.querySelectorAll("#ns-msgs > *")].map((n) => n.innerText.replace(/\\s+/g, " ").trim()).filter(Boolean);
    return texts[texts.length - 1] || "";
  })()`);
  console.log("reply:", reply.slice(0, 400));
  await browser.evaluate(`document.querySelector("#ns-msgs")?.scrollIntoView({ block: "center" })`);
  await pause(400);
  await browser.screenshot(`${prefix}-partner.png`);
  if (browser.consoleErrors.length) {
    console.log("console errors:", JSON.stringify(browser.consoleErrors.slice(0, 4)));
  }
} finally {
  await browser.close();
}
