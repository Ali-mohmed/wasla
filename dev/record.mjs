// Record the demo flow in a real browser and write the frames plus the timings.
//
//   node dev/record.mjs [baseUrl] [outDir]
//
// The captions are written as Ali explaining his own work, in the first person, because
// the rules ask for the entrant explaining the project. No voice, no synthetic narration:
// the words are on screen, and the recording says plainly that the model is scripted.
//
// This file is a development tool. It is not deployed.
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import { Browser } from "./cdp.mjs";

const base = (process.argv[2] || "http://127.0.0.1:8083").replace(/\/$/, "");
const outDir = process.argv[3] || "/tmp/rec";
const mockPort = 9100;

/** What each step says, in order. The recording shows one at a time. */
const CAPTIONS = [
  "I built Wasla: an Arabic-first kit for the open agentic web.",
  "Two fictional Cairo shops, on two different addresses.",
  "I ask in Arabic whether the koshary has gluten. It answers from the page's own data, not from the model's memory.",
  "Then I add to the cart. The assistant calls the same function my own button calls, so the page updates.",
  "Before it orders, the browser asks me in Arabic: the dishes, the total, the collection details.",
  "The sweets shop next door is a separate site with its own agent network.",
  "I approve the contact, and its answer comes back with its real prices.",
  "The same graph publishes twice, Arabic and English, and the runtime runs whichever one the page selects.",
  "Live at wasla-koshary.vercel.app. The assistant needs your own key; this recording used a scripted model.",
];

const profile = {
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

await fs.rm(outDir, { recursive: true, force: true });
await fs.mkdir(outDir, { recursive: true });

const mock = spawn(process.execPath, [new URL("./mock-router.mjs", import.meta.url).pathname, String(mockPort)], {
  stdio: "ignore",
});

const browser = await Browser.launch({ width: 1280, height: 720 });
const marks = [];
let started = 0;
let frameIndex = 0;
const frames = [];

/** Note the moment a caption starts. */
function mark() {
  marks.push({ t: (Date.now() - started) / 1000, frame: frameIndex });
}

/** Wait for the assistant to settle after a turn. */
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
  await pause(600);
}

/** Hold for a while, so the frame is on screen long enough to read. */
function pause(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Type a message the way a visitor would. */
async function ask(text) {
  await browser.evaluate(`(() => {
    const input = document.querySelector("#ns-input");
    input.focus();
    input.value = ${JSON.stringify(text)};
    input.dispatchEvent(new Event("input", { bubbles: true }));
    document.querySelector("#ns-send").click();
    return true;
  })()`);
  await pause(400);
}

try {
  // Seed the scripted model, then load the page fresh.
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

  // Start recording, and from here every step is a caption.
  browser.on("Page.screencastFrame", async (params) => {
    const file = `${outDir}/frame-${String(frameIndex).padStart(5, "0")}.jpg`;
    await fs.writeFile(file, Buffer.from(params.data, "base64"));
    frames.push({ file, t: (Date.now() - started) / 1000 });
    frameIndex += 1;
    await browser.send("Page.screencastFrameAck", { sessionId: params.sessionId }).catch(() => {});
  });
  await browser.send("Page.startScreencast", {
    format: "jpeg",
    quality: 85,
    maxWidth: 1280,
    maxHeight: 720,
    everyNthFrame: 1,
  });
  started = Date.now();
  await pause(1200);
  mark(); // caption 0: the home page
  await pause(5200);

  // 2: the question, answered from the page's data.
  mark();
  await ask("إيه المكونات اللي في الكشري، وفيه جلوتين؟");
  await settle();
  await pause(4600);

  // 3: adding to the cart.
  mark();
  await ask("ضيف كشري وسط وشوربة عدس");
  await settle();
  await pause(4600);

  // 4: the confirmation dialog, held long enough to read.
  mark();
  await ask("اطلب الأوردر استلام. اسمي أحمد، ورقمي 01012345678");
  await browser.waitFor(`!!document.querySelector("dialog.assistant-review")`, { timeoutMs: 30000 });
  await pause(5200);
  await browser.evaluate(
    `(() => { const d = document.querySelector("dialog.assistant-review"); const b = [...d.querySelectorAll("button")].find((x) => !x.classList.contains("assistant-decline")); b.click(); return true; })()`,
  );
  await settle();
  await pause(4000);

  // 5: the neighbour, the consent card, and its answer.
  mark();
  await ask("إيه الحلويات المتاحة النهاردة عند حلواني النيل؟");
  await browser.waitFor(`!!document.querySelector("#ns-msgs .ns-consent-actions")`, { timeoutMs: 30000 });
  await pause(5200);
  mark();
  await browser.evaluate(
    `(() => { const buttons = [...document.querySelectorAll("#ns-msgs .ns-consent-actions button")]; const allow = buttons.find((b) => /^\\s*allow/i.test(b.textContent)) || buttons[0]; allow.click(); return true; })()`,
  );
  await settle();
  await pause(5200);

  // 6: the language door.
  mark();
  await browser.evaluate(`document.querySelector("#lang-toggle").click()`);
  await browser.waitFor(`document.documentElement.lang === "en"`, { timeoutMs: 25000 });
  await pause(1000);
  await browser.waitFor(`!!document.querySelector("#agent-app.ns-composed-app")`, { timeoutMs: 20000 });
  mark();
  await pause(4200);
  mark();
  await pause(5000);

  await browser.send("Page.stopScreencast");
  await fs.writeFile(`${outDir}/marks.json`, JSON.stringify({ marks, frames, captions: CAPTIONS }, null, 2));
  console.log(`${frames.length} frames, ${marks.length} captions, last frame at ${frames[frames.length - 1].t.toFixed(1)}s`);
  for (const [index, entry] of marks.entries()) {
    console.log(`  ${entry.t.toFixed(1)}s  ${CAPTIONS[index] ? CAPTIONS[index].slice(0, 60) : ""}`);
  }
} finally {
  await browser.close();
  mock.kill("SIGKILL");
}
