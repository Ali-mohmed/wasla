// A scripted OpenAI-compatible router, for developing and checking the sites without a
// real key. It never calls a model: it reads the conversation, picks the next tool call
// the way a model would, and writes a short answer once the tools have answered.
//
//   node dev/mock-router.mjs 9100
//
// Then point the site's AI model settings at http://127.0.0.1:9100/v1 with any key, or
// seed that profile in a test. This file is a development tool and is not deployed.
import http from "node:http";
import { decide } from "../koshary/kit/demo-model.mjs";

const PORT = Number(process.argv[2] || 9100);

/** Everything the router decided, for a test to assert on. */
export const log = [];

/** Read a JSON request body. */
async function readJson(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
  }
  return JSON.parse(body || "{}");
}

/** Write one streamed chat completion, as OpenAI-compatible SSE. */
function stream(res, { content = "", toolCall = null, model = "mock-model" }) {
  res.writeHead(200, {
    "content-type": "text/event-stream; charset=utf-8",
    "cache-control": "no-cache",
    connection: "keep-alive",
  });
  const send = (payload) => res.write(`data: ${JSON.stringify(payload)}\n\n`);
  if (toolCall) {
    send({
      id: "chatcmpl-mock",
      object: "chat.completion.chunk",
      model,
      choices: [
        {
          index: 0,
          delta: {
            role: "assistant",
            tool_calls: [
              {
                index: 0,
                id: `call_${toolCall.name}_${Date.now()}`,
                type: "function",
                function: { name: toolCall.name, arguments: JSON.stringify(toolCall.arguments || {}) },
              },
            ],
          },
          finish_reason: null,
        },
      ],
    });
    send({
      id: "chatcmpl-mock",
      object: "chat.completion.chunk",
      model,
      choices: [{ index: 0, delta: {}, finish_reason: "tool_calls" }],
    });
  } else {
    // A few small chunks, so the page shows the text arriving.
    const parts = content.match(/[\s\S]{1,40}/g) || [""];
    for (const part of parts) {
      send({
        id: "chatcmpl-mock",
        object: "chat.completion.chunk",
        model,
        choices: [{ index: 0, delta: { role: "assistant", content: part }, finish_reason: null }],
      });
    }
    send({
      id: "chatcmpl-mock",
      object: "chat.completion.chunk",
      model,
      choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
    });
  }
  res.write("data: [DONE]\n\n");
  res.end();
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://127.0.0.1:${PORT}`);
  if (request.method === "GET" && url.pathname.endsWith("/models")) {
    response.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*" });
    response.end(JSON.stringify({ object: "list", data: [{ id: "mock-model", object: "model", owned_by: "local" }] }));
    return;
  }
  if (request.method === "OPTIONS") {
    // A public https page calling a loopback router needs this, or Chrome blocks it as a
    // private network request. Only the development router needs it.
    response.writeHead(204, {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "*",
      "access-control-allow-methods": "POST, GET, OPTIONS",
      "access-control-allow-private-network": "true",
    });
    response.end();
    return;
  }
  if (request.method === "POST" && url.pathname.endsWith("/chat/completions")) {
    const body = await readJson(request);
    const decision = decide(body);
    log.push({ at: new Date().toISOString(), tools: toolNames(body), decision });
    response.setHeader("access-control-allow-origin", "*");
    response.setHeader("access-control-allow-private-network", "true");
    stream(response, decision.toolCall ? { toolCall: decision.toolCall } : { content: decision.content });
    return;
  }
  if (request.method === "GET" && url.pathname === "/log") {
    response.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*" });
    response.end(JSON.stringify(log));
    return;
  }
  response.writeHead(404, { "access-control-allow-origin": "*" });
  response.end("not found");
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`mock router on http://127.0.0.1:${PORT}/v1`);
});
