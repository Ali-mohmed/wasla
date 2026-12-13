// Capture the English page with the assistant composed, for the video's "publishes twice" beat.
//   node dev/shot-en.mjs [baseUrl] [outFile]
import { spawn } from "node:child_process";
import { Browser } from "./cdp.mjs";

const base = (process.argv[2] || "http://127.0.0.1:8083").replace(/\/$/, "");
const out = process.argv[3] || "/tmp/story/english2.png";
const mockPort = 9101;
const profile = {
  version: 1,
  selectedId: "p_mock",
  updatedAt: new Date().toISOString(),
  profiles: [{ id: "p_mock", name: "Scripted router", key: "mock-key", model: "mock-model", router: `http://127.0.0.1:${mockPort}/v1`, runner: false, updatedAt: new Date().toISOString() }],
};
const mock = spawn(process.execPath, [new URL("./mock-router.mjs", import.meta.url).pathname, String(mockPort)], { stdio: "ignore" });
const browser = await Browser.launch({ width: 1280, height: 720 });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  await browser.goto(`${base}/`);
  await browser.evaluate(`(() => {
    const store = ${JSON.stringify(profile)};
    localStorage.setItem("nsweb-byok-profiles-v1", JSON.stringify(store));
    document.cookie = "nsweb_byok_profiles_v1=" + encodeURIComponent(JSON.stringify(store)) + "; path=/; max-age=3600";
    return true;
  })()`);
  await browser.goto(`${base}/?lang=en`);
  await browser.waitFor(`document.documentElement.lang === "en"`, { timeoutMs: 25000 });
  await browser.waitFor(`!!document.querySelector("#agent-app.ns-composed-app")`, { timeoutMs: 25000 });
  await browser.waitFor(`!document.querySelector("#ns-send").disabled`, { timeoutMs: 25000 });
  await pause(800);
  await browser.evaluate(`(() => {
    const input = document.querySelector("#ns-input");
    input.focus();
    input.value = "What is in the koshary, and does it contain gluten?";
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
  await browser.evaluate(`(() => {
    const msgs = document.querySelector("#ns-msgs");
    const last = msgs && msgs.lastElementChild;
    if (last) last.scrollIntoView({ block: "center" });
    else if (msgs) msgs.scrollIntoView({ block: "center" });
    return true;
  })()`);
  await pause(1200);
  await browser.screenshot(out);
  console.log("wrote", out);
} finally {
  await browser.close();
  mock.kill("SIGKILL");
}
