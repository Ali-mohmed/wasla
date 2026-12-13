// A very small Chrome DevTools Protocol driver, for checking the sites in a real browser
// without a framework. Node 22 has a global WebSocket, so this needs no dependency.
//
// It is a development tool: it launches the Chrome on this machine, drives one tab, reads
// the page, and writes screenshots. It is not part of the published site.
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs/promises";
import http from "node:http";

/** The Chrome binary, or the value of CHROME. */
const CHROME = process.env.CHROME || "/usr/bin/google-chrome";

/** Wait for a port to answer on loopback. */
async function waitForPort(port, timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const body = await new Promise((resolve, reject) => {
        const request = http.get(`http://127.0.0.1:${port}/json/version`, (response) => {
          let text = "";
          response.on("data", (chunk) => (text += chunk));
          response.on("end", () => resolve(text));
        });
        request.on("error", reject);
      });
      return JSON.parse(body);
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  }
  throw new Error(`Chrome did not open a debugging port on ${port}`);
}

/** A browser session on one tab. */
export class Browser {
  /**
   * Launch Chrome and attach to its first page.
   *
   * @param {object} options width, height and extraArgs.
   * @returns {Promise<Browser>} The session.
   */
  static async launch({ width = 1280, height = 900, port = 9333, extraArgs = [] } = {}) {
    const profile = `/tmp/wasla-chrome-${port}`;
    await fs.rm(profile, { recursive: true, force: true });
    const child = spawn(
      CHROME,
      [
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--no-first-run",
        "--disable-dev-shm-usage",
        "--hide-scrollbars",
        `--window-size=${width},${height}`,
        `--remote-debugging-port=${port}`,
        `--user-data-dir=${profile}`,
        ...extraArgs,
        "about:blank",
      ],
      { stdio: "ignore" },
    );
    const version = await waitForPort(port);
    const socket = new WebSocket(version.webSocketDebuggerUrl);
    await once(socket, "open");
    const browser = new Browser(socket, child, port);
    await browser.attach();
    await browser.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    return browser;
  }

  constructor(socket, child, port) {
    this.socket = socket;
    this.child = child;
    this.port = port;
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
    this.consoleErrors = [];
    this.sessionId = null;
    // Handlers for protocol events, keyed by method name.
    this.handlers = new Map();
    socket.addEventListener("message", (event) => this.receive(event.data));
  }

  /** Route a protocol message to its caller, or keep it as an event. */
  receive(raw) {
    const message = JSON.parse(raw);
    if (message.method && this.handlers.has(message.method)) {
      this.handlers.get(message.method)(message.params);
    }
    if (message.id && this.pending.has(message.id)) {
      const { resolve, reject } = this.pending.get(message.id);
      this.pending.delete(message.id);
      if (message.error) {
        reject(new Error(`${message.error.message} (${JSON.stringify(message.error.data || "")})`));
      } else {
        resolve(message.result);
      }
      return;
    }
    if (message.method === "Runtime.exceptionThrown") {
      this.consoleErrors.push(message.params.exceptionDetails?.exception?.description || "exception");
    }
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      this.consoleErrors.push(message.params.args.map((arg) => arg.value ?? arg.description ?? "").join(" "));
    }
    this.events.push(message);
  }

  /**
   * Subscribe to a protocol event.
   *
   * @param {string} method The CDP method name, such as "Page.screencastFrame".
   * @param {Function} handler Called with the event params.
   */
  on(method, handler) {
    this.handlers.set(method, handler);
  }

  /** Send one protocol command. */
  send(method, params = {}) {
    const id = this.nextId++;
    const payload = { id, method, params };
    if (this.sessionId) {
      payload.sessionId = this.sessionId;
    }
    this.socket.send(JSON.stringify(payload));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`Timed out: ${method}`));
        }
      }, 30000);
    });
  }

  /** Attach to the first page target. */
  async attach() {
    const { targetInfos } = await this.send("Target.getTargets");
    const page = targetInfos.find((target) => target.type === "page");
    const { sessionId } = await this.send("Target.attachToTarget", {
      targetId: page.targetId,
      flatten: true,
    });
    this.sessionId = sessionId;
    await this.send("Page.enable");
    await this.send("Runtime.enable");
  }

  /** Open a page and wait for its load event. */
  async goto(url) {
    this.events.length = 0;
    const loaded = new Promise((resolve) => {
      const timer = setInterval(() => {
        if (this.events.some((event) => event.method === "Page.loadEventFired")) {
          clearInterval(timer);
          resolve();
        }
      }, 50);
      setTimeout(() => {
        clearInterval(timer);
        resolve();
      }, 20000);
    });
    await this.send("Page.navigate", { url });
    await loaded;
  }

  /** Run an expression in the page and return its value. */
  async evaluate(expression) {
    const result = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || "evaluate failed");
    }
    return result.result.value;
  }

  /** Wait until an expression is truthy, then return its value. */
  async waitFor(expression, { timeoutMs = 15000, intervalMs = 120 } = {}) {
    const started = Date.now();
    let last = null;
    while (Date.now() - started < timeoutMs) {
      last = await this.evaluate(expression);
      if (last) {
        return last;
      }
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
    throw new Error(`Timed out waiting for: ${expression}\nlast value: ${JSON.stringify(last)}`);
  }

  /** Save a screenshot of the current page. */
  async screenshot(path, { fullPage = false } = {}) {
    let clip;
    if (fullPage) {
      const height = await this.evaluate("Math.ceil(document.documentElement.scrollHeight)");
      clip = { x: 0, y: 0, width: 0, height, scale: 1 };
      const { width } = await this.send("Page.getLayoutMetrics").then((m) => m.cssContentSize);
      clip.width = Math.ceil(width);
    }
    const { data } = await this.send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: Boolean(fullPage),
      ...(clip ? { clip } : {}),
    });
    await fs.writeFile(path, Buffer.from(data, "base64"));
    return path;
  }

  /** Set the viewport, for checking a phone layout. */
  async resize(width, height) {
    await this.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 700,
    });
  }

  /** Close Chrome. */
  async close() {
    try {
      await this.send("Browser.close");
    } catch {
      // Already gone.
    }
    this.child.kill("SIGKILL");
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}
