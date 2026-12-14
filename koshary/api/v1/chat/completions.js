// The demo model, served from the site itself: an OpenAI-compatible endpoint backed by the
// scripted model in kit/demo-model.mjs. No key, no cost, and no real model behind it.
//
// The page labels this plainly wherever it is used. A visitor who saves their own key gets
// their own provider instead; this endpoint is never called with anyone's key.
import { decide } from "../../../kit/demo-model.mjs";

const MODEL = "demo-scripted";

/** Write one streamed chat completion, as OpenAI-compatible SSE. */
function stream(response, { content = "", toolCall = null }) {
  response.writeHead(200, {
    "content-type": "text/event-stream; charset=utf-8",
    "cache-control": "no-cache, no-transform",
    connection: "keep-alive",
    "access-control-allow-origin": "*",
  });
  const send = (payload) => response.write(`data: ${JSON.stringify(payload)}\n\n`);
  if (toolCall) {
    send({
      id: "chatcmpl-demo",
      object: "chat.completion.chunk",
      model: MODEL,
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
      id: "chatcmpl-demo",
      object: "chat.completion.chunk",
      model: MODEL,
      choices: [{ index: 0, delta: {}, finish_reason: "tool_calls" }],
    });
  } else {
    const parts = (content || "").match(/[\s\S]{1,40}/g) || [""];
    for (const part of parts) {
      send({
        id: "chatcmpl-demo",
        object: "chat.completion.chunk",
        model: MODEL,
        choices: [{ index: 0, delta: { role: "assistant", content: part }, finish_reason: null }],
      });
    }
    send({
      id: "chatcmpl-demo",
      object: "chat.completion.chunk",
      model: MODEL,
      choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
    });
  }
  response.write("data: [DONE]\n\n");
  response.end();
}

export default async function handler(request, response) {
  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "*",
      "access-control-allow-methods": "POST, GET, OPTIONS",
    });
    response.end();
    return;
  }
  if (request.method !== "POST") {
    response.writeHead(405, { "content-type": "application/json", "access-control-allow-origin": "*" });
    response.end(JSON.stringify({ error: "POST only" }));
    return;
  }
  let body = request.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  if (!body || typeof body !== "object") {
    body = {};
  }
  stream(response, decide(body));
}
