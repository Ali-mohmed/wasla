// Drive the koshary site through a real conversation in a real browser, against the
// scripted router, and screenshot each step. This is how the demo script was checked
// before any key existed.
//
//   node dev/e2e.mjs [baseUrl] [mockPort]
//
// Expects the static server on baseUrl and the mock router on mockPort (this script
// starts it). Prints one line per step and saves /tmp/e2e-<step>.png.
import { spawn } from "node:child_process";
import { Browser } from "./cdp.mjs";

const base = (process.argv[2] || "http://127.0.0.1:8083").replace(/\/$/, "");
const mockPort = Number(process.argv[3] || 9100);
const mock = spawn(process.execPath, [new URL("./mock-router.mjs", import.meta.url).pathname, String(mockPort)], {
  stdio: "ignore",
});

/** The BYOK profile the page should find on its next load. */
const PROFILE = {
  version: 1,
  selectedId: "p_mock",
  updatedAt: new Date().toISOString(),
  profiles: [
    {
      id: "p_mock",
      name: "Scripted router",
      key: "mock-key",
      model: "mock-model",
      router: `http://127.0.0.1:${mockPort}/v1`,
      runner: false,
      updatedAt: new Date().toISOString(),
    },
  ],
};

/** Wait for the assistant to finish the turn it is on. */
async function settle(browser) {
  await browser.waitFor(
    `(() => {
      const send = document.querySelector("#ns-send");
      const busy = document.querySelector("#agent-app .ns-turn-status");
      const modal = document.querySelector("dialog.assistant-review");
      const consent = document.querySelector("#ns-msgs .ns-consent-actions");
      return (!send || !send.disabled) && !busy && !modal && !consent;
    })()`,
    { timeoutMs: 30000 },
  );
  await new Promise((resolve) => setTimeout(resolve, 250));
}

/** Ask the assistant one thing, the way a visitor would. */
async function ask(browser, text) {
  await browser.evaluate(`(() => {
    const input = document.querySelector("#ns-input");
    input.focus();
    input.value = ${JSON.stringify(text)};
    input.dispatchEvent(new Event("input", { bubbles: true }));
    document.querySelector("#ns-send").click();
    return true;
  })()`);
  await new Promise((resolve) => setTimeout(resolve, 400));
}

/** The last thing the assistant said. */
function lastAnswer(browser) {
  return browser.evaluate(
    `(() => {
      const bots = [...document.querySelectorAll("#ns-msgs .ns-msg.bot")].filter((el) => !el.classList.contains("ns-consent"));
      const last = bots[bots.length - 1];
      return last ? last.innerText.trim().slice(0, 600) : "";
    })()`,
  );
}

const browser = await Browser.launch({ width: 1280, height: 1100 });
let failed = 0;
try {
  // Load once so the origin exists, seed the profile, then load again.
  await browser.goto(`${base}/`);
  await browser.evaluate(`(() => {
    const store = ${JSON.stringify(PROFILE)};
    localStorage.setItem("nsweb-byok-profiles-v1", JSON.stringify(store));
    document.cookie = "nsweb_byok_profiles_v1=" + encodeURIComponent(JSON.stringify(store)) + "; path=/; max-age=3600";
    return true;
  })()`);
  await browser.goto(`${base}/`);
  await browser.waitFor(`!!document.querySelector("#agent-app.ns-composed-app")`, { timeoutMs: 20000 });
  await browser.waitFor(`!document.querySelector("#ns-send").disabled`, { timeoutMs: 20000 });
  console.log("booted with the scripted router");
  await browser.screenshot("/tmp/e2e-0-ready.png", { fullPage: true });

  // 1. A question answered from the page's own data.
  await ask(browser, "إيه المكونات اللي في الكشري، وفيه جلوتين؟");
  await settle(browser);
  const answer1 = await lastAnswer(browser);
  console.log("\n1) question →", answer1.replace(/\s+/g, " ").slice(0, 220));
  if (!/جلوتين|كشري|القائمة/.test(answer1)) {
    console.log("   FAIL: the answer does not look grounded");
    failed += 1;
  }
  await browser.screenshot("/tmp/e2e-1-question.png", { fullPage: true });

  // 2. A write: the cart changes on the page.
  await ask(browser, "ضيف كشري وسط وشوربة عدس");
  await settle(browser);
  const cart = await browser.evaluate(
    `[...document.querySelectorAll(".cart-line")].map((line) => line.innerText.replace(/\\s+/g, " ").trim())`,
  );
  const answer2 = await lastAnswer(browser);
  console.log("2) add →", cart.join(" | "), "|", answer2.replace(/\s+/g, " ").slice(0, 160));
  if (cart.length < 1) {
    console.log("   FAIL: the cart did not change on the page");
    failed += 1;
  }
  await browser.screenshot("/tmp/e2e-2-cart.png", { fullPage: true });

  // 3. The irreversible action: the dialog, then the order.
  await ask(browser, "اطلب الأوردر استلام. اسمي أحمد، ورقمي 01012345678");
  await browser.waitFor(`!!document.querySelector("dialog.assistant-review")`, { timeoutMs: 30000 });
  const dialog = await browser.evaluate(
    `(() => { const d = document.querySelector("dialog.assistant-review"); return d ? d.innerText.replace(/\\s+/g, " ").slice(0, 500) : ""; })()`,
  );
  console.log("3) dialog →", dialog);
  await browser.screenshot("/tmp/e2e-3-dialog.png");
  const confirmed = await browser.evaluate(
    `(() => { const d = document.querySelector("dialog.assistant-review"); const button = [...d.querySelectorAll("button")].find((b) => !b.classList.contains("assistant-decline")); if (!button) return false; button.click(); return true; })()`,
  );
  if (!confirmed) {
    console.log("   FAIL: the dialog had no confirm button");
    failed += 1;
  }
  await settle(browser);
  const receipt = await browser.evaluate(
    `(() => { const box = document.querySelector("#receipt"); return box && !box.hidden ? box.innerText.replace(/\\s+/g, " ").slice(0, 300) : ""; })()`,
  );
  console.log("   receipt →", receipt || "(none)");
  if (!receipt) {
    console.log("   FAIL: no receipt on the page after confirming");
    failed += 1;
  }
  await browser.screenshot("/tmp/e2e-4-receipt.png", { fullPage: true });

  // 4. The partner: the consent card, then the neighbour's answer.
  await ask(browser, "إيه الحلويات المتاحة النهاردة عند حلواني النيل؟");
  await browser.waitFor(`!!document.querySelector("#ns-msgs .ns-consent-actions")`, { timeoutMs: 30000 });
  const consent = await browser.evaluate(
    `(() => { const card = document.querySelector("#ns-msgs .ns-consent"); return card ? card.innerText.replace(/\\s+/g, " ").slice(0, 400) : ""; })()`,
  );
  console.log("4) consent card →", consent);
  await browser.screenshot("/tmp/e2e-5-consent.png");
  await browser.evaluate(
    `(() => { const buttons = [...document.querySelectorAll("#ns-msgs .ns-consent-actions button")]; const allow = buttons.find((b) => /allow|السماح/i.test(b.textContent) && !/always/i.test(b.textContent)) || buttons[0]; allow.click(); return true; })()`,
  );
  await settle(browser);
  const answer4 = await lastAnswer(browser);
  console.log("   partner answer →", answer4.replace(/\s+/g, " ").slice(0, 240));
  if (!/حلواني|النيل|Nile/.test(answer4)) {
    console.log("   FAIL: the partner's answer did not come back");
    failed += 1;
  }
  await browser.screenshot("/tmp/e2e-6-partner.png", { fullPage: true });

  console.log(failed ? `\n${failed} step(s) failed` : "\nall steps passed");
  process.exitCode = failed ? 1 : 0;
} catch (error) {
  console.error("e2e stopped:", error.message);
  if (browser.consoleErrors.length) {
    console.error("console errors:\n - " + browser.consoleErrors.slice(0, 6).join("\n - "));
  }
  await browser.screenshot("/tmp/e2e-failure.png", { fullPage: true });
  process.exitCode = 1;
} finally {
  await browser.close();
  mock.kill("SIGKILL");
}
