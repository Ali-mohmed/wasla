// Capture one still per beat of the demo, in order, so a caption can be timed to the
// picture instead of guessed from wall-clock marks.
//
//   node dev/story.mjs [baseUrl] [outDir]
//
// Then build.mjs turns the stills and the captions into a video. Development only.
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import { Browser } from "./cdp.mjs";

const base = (process.argv[2] || "http://127.0.0.1:8083").replace(/\/$/, "");
const outDir = process.argv[3] || "/tmp/story";
const mockPort = 9100;

/** One line per beat. The picture is taken when the beat is ready. */
const BEATS = [
  { shot: "home", caption: "I built Wasla: an Arabic-first kit for the open agentic web. Two fictional Cairo shops, on two different addresses." },
  { shot: "ask", caption: "I ask in Arabic whether the koshary has gluten. It answers from the page's own data, not from the model's memory.", ask: "إيه المكونات اللي في الكشري، وفيه جلوتين؟" },
  { shot: "cart", caption: "I add to the cart. The assistant calls the same function my own button calls, so the page updates.", ask: "ضيف كشري وسط وشوربة عدس" },
  { shot: "dialog", caption: "Before it orders, the browser asks me in Arabic: the dishes, the total and the collection details. Nothing is charged.", ask: "اطلب الأوردر استلام. اسمي أحمد، ورقمي 01012345678", dialog: true },
  { shot: "receipt", caption: "I confirm, and the order number appears on the page, in the same place my own form would put it.", confirm: true },
  { shot: "consent", caption: "The sweets shop next door is a separate site with its own agent network. My assistant asks it directly.", ask: "إيه الحلويات المتاحة النهاردة عند حلواني النيل؟", consent: true },
  { shot: "partner", caption: "I approve the contact, and its answer comes back with its real prices: konafa, basbousa, and the baklava sold out.", allow: true },
  { shot: "english", caption: "The same graph publishes twice, Arabic and English. The runtime runs whichever one the page selects." },
  { shot: "end", caption: "Live at wasla-koshary.vercel.app. The assistant needs your own key; this recording used a scripted model." },
];

const profile = {
  version: 1,
  selectedId: "p_mock",
  updatedAt: new Date().toISOString(),
  profiles: [{ id: "p_mock", name: "Scripted router", key: "mock-key", model: "mock-model", router: `http://127.0.0.1:${mockPort}/v1`, runner: false, updatedAt: new Date().toISOString() }],
};

await fs.rm(outDir, { recursive: true, force: true });
await fs.mkdir(outDir, { recursive: true });
const mock = spawn(process.execPath, [new URL("./mock-router.mjs", import.meta.url).pathname, String(mockPort)], { stdio: "ignore" });
const browser = await Browser.launch({ width: 1280, height: 720 });

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Wait until the assistant has finished its turn. */
async function settle(timeoutMs = 30000) {
  await browser.waitFor(
    `(() => {
      const send = document.querySelector("#ns-send");
      const busy = document.querySelector("#agent-app .ns-turn-status");
      const modal = document.querySelector("dialog.assistant-review");
      const consent = document.querySelector("#ns-msgs .ns-consent-actions");
      return (!send || !send.disabled) && !busy && !modal && !consent;
    })()`,
    { timeoutMs },
  );
  await pause(500);
}

/** Type a message and send it. */
async function ask(text) {
  await browser.evaluate(`(() => {
    const input = document.querySelector("#ns-input");
    input.focus();
    input.value = ${JSON.stringify(text)};
    input.dispatchEvent(new Event("input", { bubbles: true }));
    document.querySelector("#ns-send").click();
    return true;
  })()`);
  await pause(300);
}

const written = [];
try {
  await browser.goto(`${base}/`);
  await browser.evaluate(`(() => {
    const store = ${JSON.stringify(profile)};
    localStorage.setItem("nsweb-byok-profiles-v1", JSON.stringify(store));
    document.cookie = "nsweb_byok_profiles_v1=" + encodeURIComponent(JSON.stringify(store)) + "; path=/; max-age=3600";
    return true;
  })()`);
  await browser.goto(`${base}/`);
  await browser.waitFor(`!!document.querySelector("#agent-app.ns-composed-app")`, { timeoutMs: 20000 });
  await browser.waitFor(`!document.querySelector("#ns-send").disabled`, { timeoutMs: 20000 });

  for (const beat of BEATS) {
    if (beat.ask) {
      await ask(beat.ask);
    }
    if (beat.dialog) {
      await browser.waitFor(`!!document.querySelector("dialog.assistant-review")`, { timeoutMs: 30000 });
    } else if (beat.consent) {
      await browser.waitFor(`!!document.querySelector("#ns-msgs .ns-consent-actions")`, { timeoutMs: 30000 });
    } else if (beat.allow) {
      await browser.evaluate(
        `(() => { const buttons = [...document.querySelectorAll("#ns-msgs .ns-consent-actions button")]; const allow = buttons.find((b) => /^\\s*allow/i.test(b.textContent)) || buttons[0]; allow.click(); return true; })()`,
      );
      await settle();
    } else if (beat.confirm) {
      await browser.evaluate(
        `(() => { const d = document.querySelector("dialog.assistant-review"); const b = [...d.querySelectorAll("button")].find((x) => !x.classList.contains("assistant-decline")); b.click(); return true; })()`,
      );
      await settle();
    } else if (beat.ask) {
      await settle();
    }
    if (beat.shot === "english" || beat.shot === "end") {
      if (beat.shot === "english") {
        await browser.evaluate(`document.querySelector("#lang-toggle").click()`);
        await browser.waitFor(`document.documentElement.lang === "en"`, { timeoutMs: 25000 });
        await pause(1200);
        await browser.waitFor(`!!document.querySelector("#agent-app.ns-composed-app")`, { timeoutMs: 20000 });
        // Scroll to the assistant so the English chat is in the picture.
        await browser.evaluate(`document.querySelector("#assistant").scrollIntoView({block: "start"})`);
        await pause(800);
      }
    }
    await pause(400);
    const file = `${outDir}/${beat.shot}.png`;
    await browser.screenshot(file);
    written.push({ file, caption: beat.caption });
    console.log(`shot ${beat.shot}`);
  }
  await fs.writeFile(`${outDir}/beats.json`, JSON.stringify(written, null, 2));
} finally {
  if (browser.consoleErrors.length) {
    console.log("console errors:", JSON.stringify(browser.consoleErrors.slice(0, 10), null, 2));
  }
  await browser.close();
  mock.kill("SIGKILL");
}
