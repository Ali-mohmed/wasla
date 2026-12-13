// Serve a built site with the exact Content-Security-Policy that vercel.json sends, so the
// policy can be checked before it is deployed.
//
//   node dev/serve-csp.mjs koshary 8084
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const site = process.argv[2] || "koshary";
const port = Number(process.argv[3] || 8084);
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
  ".svg": "image/svg+xml",
};

http
  .createServer((request, response) => {
    const url = new URL(request.url, `http://127.0.0.1:${port}`);
    let file = path.join(root, decodeURIComponent(url.pathname));
    if (file.endsWith("/")) {
      file = path.join(file, "index.html");
    }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      file = path.join(root, "index.html");
    }
    const body = fs.readFileSync(file);
    response.writeHead(200, {
      ...headers,
      "content-type": TYPES[path.extname(file)] || "application/octet-stream",
    });
    response.end(body);
  })
  .listen(port, "127.0.0.1", () => {
    console.log(`serving ${site} on http://127.0.0.1:${port} with the deployed headers`);
    console.log(`content-security-policy: ${headers["Content-Security-Policy"] || "(none)"}`);
  });
