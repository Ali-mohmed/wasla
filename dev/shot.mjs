// Take screenshots of a page at two widths and report what the browser complained about.
//
//   node dev/shot.mjs http://127.0.0.1:8083/ /tmp/koshary
//
// It waits for the runtime to compose the assistant, so a screenshot shows the real
// mounted state rather than the placeholder.
import { Browser } from "./cdp.mjs";

const [url, prefix = "/tmp/shot", ...rest] = process.argv.slice(2);
const wait = Number(rest[0] || 0);

const browser = await Browser.launch({ width: 1280, height: 1000 });
try {
  await browser.goto(url);
  if (wait) {
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  const state = await browser.evaluate(`(() => {
    const app = document.querySelector("#agent-app");
    return {
      title: document.title,
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      composed: !!app && app.classList.contains("ns-composed-app"),
      status: (document.querySelector("#assistant-status") || {}).textContent || "",
      dishes: document.querySelectorAll(".dish").length,
      facts: document.querySelectorAll(".fact").length,
      cartLines: document.querySelectorAll(".cart-line").length,
      errors: window.__errors || [],
    };
  })()`);
  console.log(JSON.stringify(state, null, 2));
  await browser.screenshot(`${prefix}-desktop.png`, { fullPage: true });
  await browser.resize(390, 844);
  await new Promise((resolve) => setTimeout(resolve, 400));
  await browser.screenshot(`${prefix}-mobile.png`, { fullPage: true });
  if (browser.consoleErrors.length) {
    console.log("CONSOLE ERRORS:");
    for (const line of browser.consoleErrors) {
      console.log(" -", line.slice(0, 300));
    }
  } else {
    console.log("no console errors");
  }
} finally {
  await browser.close();
}
