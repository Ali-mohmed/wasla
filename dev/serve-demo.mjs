// Serve a site locally with its deployed headers and its Vercel API functions, so demo mode
// can be tested before it is deployed.
//
//   node dev/serve-demo.mjs koshary 8086
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import chat from "../koshary/api/v1/chat/completions.js";
import models from "../koshary/api/v1/models.js";

const site = process.argv[2] || "koshary";
const port = Number(process.argv[3] || 8086);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", site);
const config = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
const headers = Object.fromEntries(
  (config.headers?.[0]?.headers || []).map((header) => [header.key, header.value]),
);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".hocon": "text/plain; charset=utf-8",
};

/** Read a request body as text. */
async function readBody(request) {
  let text = "";
  for await (const chunk of request) {
    text += chunk;
  }
  return text;
}

http
  .createServer(async (request, response) => {
    const url = new URL(request.url, `http://127.0.0.1:${port}`);
    if (url.pathname === "/api/v1/chat/completions") {
      const raw = await readBody(request);
      let body = {};
      try {
        body = JSON.parse(raw || "{}");
      } catch {
        body = {};
      }
      await chat({ method: request.method, body, headers: request.headers }, response);
      return;
    }
    if (url.pathname === "/api/v1/models") {
      models(request, response);
      return;
    }
    let file = path.join(root, decodeURIComponent(url.pathname));
    if (file.endsWith("/")) {
      file = path.join(file, "index.html");
    }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      file = path.join(root, "index.html");
    }
    response.writeHead(200, {
      ...headers,
      "content-type": TYPES[path.extname(file)] || "application/octet-stream",
    });
    response.end(fs.readFileSync(file));
  })
  .listen(port, "127.0.0.1", () => {
    console.log(`serving ${site} on http://127.0.0.1:${port} with headers and API functions`);
  });
