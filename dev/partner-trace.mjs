// What actually happens on the live site when a stranger asks the assistant about the sweets
// shop next door: dump the messages, the consent card if it appears, and the final reply.
//
//   node dev/partner-trace.mjs [baseUrl]
import { Browser } from "./cdp.mjs";

const base = (process.argv[2] || "https://wasla-koshary.vercel.app").replace(/\/$/, "");
const browser = await Browser.launch({ width: 1280, height: 1000 });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  await browser.goto(`${base}/`);
  await browser.evaluate(`(() => { localStorage.clear(); return true; })()`);
  await browser.goto(`${base}/`);
  await browser.waitFor(`!!document.querySelector("#agent-app.ns-composed-app")`, { timeoutMs: 30000 });
  await browser.waitFor(`!document.querySelector("#ns-send")?.disabled`, { timeoutMs: 30000 });
  const mode = await browser.evaluate(`(() => ({
    demo: document.documentElement.dataset.demoMode || "",
    badge: !document.querySelector("#demo-badge")?.hidden,
  }))()`);
  console.log("mode:", JSON.stringify(mode));
  await browser.evaluate(`(() => {
    const input = document.querySelector("#ns-input");
    input.focus();
    input.value = "إيه الحلويات المتاحة النهاردة عند حلواني النيل؟";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    document.querySelector("#ns-send").click();
    return true;
  })()`);
  for (let i = 0; i < 8; i += 1) {
    await pause(5000);
    const state = await browser.evaluate(`(() => {
      const texts = [...document.querySelectorAll("#ns-msgs > *")].map((n) => n.innerText.replace(/\\s+/g, " ").trim()).filter(Boolean);
      return {
        consent: !!document.querySelector("#ns-msgs .ns-consent-actions"),
        busy: !!document.querySelector("#agent-app .ns-turn-status"),
        last: texts[texts.length - 1] || "",
        count: texts.length,
      };
    })()`);
    console.log(i, JSON.stringify(state).slice(0, 300));
    if (state.consent) {
      await browser.evaluate(`(() => {
        const buttons = [...document.querySelectorAll("#ns-msgs .ns-consent-actions button")];
        const allow = buttons.find((b) => /^\\s*allow/i.test(b.textContent)) || buttons[0];
        allow.click();
        return true;
      })()`);
      for (let j = 0; j < 6; j += 1) {
        await pause(5000);
        const after = await browser.evaluate(`(() => {
          const texts = [...document.querySelectorAll("#ns-msgs > *")].map((n) => n.innerText.replace(/\\s+/g, " ").trim()).filter(Boolean);
          return { last: texts[texts.length - 1] || "", busy: !!document.querySelector("#agent-app .ns-turn-status") };
        })()`);
        console.log("after allow", j, JSON.stringify(after).slice(0, 320));
        if (!after.busy) {
          break;
        }
      }
      break;
    }
    if (!state.busy && state.count > 2) {
      break;
    }
  }
  await browser.screenshot("/tmp/partner-trace.png");
} finally {
  await browser.close();
}
