// A scripted OpenAI-compatible router, for developing and checking the sites without a
// real key. It never calls a model: it reads the conversation, picks the next tool call
// the way a model would, and writes a short answer once the tools have answered.
//
//   node dev/mock-router.mjs 9100
//
// Then point the site's AI model settings at http://127.0.0.1:9100/v1 with any key, or
// seed that profile in a test. This file is a development tool and is not deployed.
import http from "node:http";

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

/** The tool names the runtime offered, in order. */
function toolNames(body) {
  return (body.tools || []).map((tool) => tool?.function?.name).filter(Boolean);
}

/** The tool results so far in this conversation, newest last. */
function toolResults(messages) {
  return messages.filter((message) => message.role === "tool");
}

/** The last thing the visitor typed. */
function lastUserText(messages) {
  const user = [...messages].reverse().find((message) => message.role === "user");
  if (!user) {
    return "";
  }
  return typeof user.content === "string" ? user.content : JSON.stringify(user.content);
}

/** The first tool whose name ends with one of these. */
function findTool(names, ...suffixes) {
  for (const suffix of suffixes) {
    const match = names.find((name) => name === suffix || name.endsWith(`_${suffix}`) || name.endsWith(suffix));
    if (match) {
      return match;
    }
  }
  return null;
}

/** The JSON a tool result carries, or null. */
function resultJson(message) {
  try {
    return JSON.parse(message.content);
  } catch {
    return null;
  }
}

/**
 * Decide the next step, the way a competent model would for these two sites.
 *
 * @param {object} body The chat request.
 * @returns {{toolCall?: object, content?: string}} What to send back.
 */
export function decide(body) {
  const messages = body.messages || [];
  const names = toolNames(body);
  const results = toolResults(messages);
  const text = lastUserText(messages);
  const arabic = /[\u0600-\u06FF]/.test(text);
  const partner = names.find((name) => !name.startsWith("website_") && name !== "render_cruse" && name !== "koshary_assistant" && name !== "sweets_assistant");
  const wantsSweets = /حلويات|كنافة|بسبوسة|sweet|dessert|konafa|kunafa|basbousa/i.test(text);
  const wantsAdd = /ضيف|أضف|هات|add|put/i.test(text);
  const wantsOrder = /أوردر|اوردر|اطلب|order|deliver|توصيل/i.test(text);
  const readTool = findTool(names, "get_shop_state", "get_offer", "get_sweets_offer", "get_tonight_offer");

  // A partner call has already answered: report what it said.
  if (results.length && results[results.length - 1].name === partner) {
    const data = resultJson(results[results.length - 1]) || {};
    const offer = data.result || data;
    const partnerText = typeof offer.text === "string" ? offer.text : typeof offer === "string" ? offer : "";
    const lines = partnerText
      ? partnerText
      : Array.isArray(offer.items)
        ? offer.items.map((item) => `${item.name} — ${item.priceLabel || item.price}`).join("، ")
        : JSON.stringify(offer).slice(0, 400);
    return {
      content: arabic
        ? `حلواني النيل عندهم النهاردة: ${lines}. الطلب بيتكمّل من موقعهم، واللينك موجود في قسم «حلويات بعد الأكل».`
        : `Nile Sweets has today: ${lines}. The order is finished on their site; the link is in the "Something sweet after" section.`,
    };
  }

  // Ask the neighbour what it has, after the visitor agreed to the consent card.
  if (partner && wantsSweets && !results.some((result) => result.name === partner)) {
    return {
      toolCall: {
        name: partner,
        arguments: {
          request: arabic ? "إيه الحلويات المتاحة النهاردة وأسعارها؟" : "What sweets do you have today, and what do they cost?",
        },
      },
    };
  }

  // A write has answered. Do not call it again: answer with what the site now shows.
  const lastResult = results[results.length - 1];
  const lastIsWrite = lastResult && /add_to_cart|set_cart_quantities|place_demo_order/.test(lastResult.name || "");
  if (lastIsWrite) {
    const data = resultJson(lastResult) || {};
    const result = data.result || data;
    if (lastResult.name.includes("place_demo_order") && result.order) {
      const order = result.order;
      return {
        content: arabic
          ? `اتعمل الأوردر ${order.orderNumber}: ${order.totalLabel}، ${order.destination}، ${order.when}. الدفع كاش.`
          : `Order ${order.orderNumber} is placed: ${order.totalLabel}, ${order.destination}, ${order.when}. Pay cash.`,
      };
    }
    const cart = result.cart || {};
    const lines = (cart.lines || []).map((line) => `${line.quantity} × ${line.name} (${line.lineTotalLabel})`).join(arabic ? "، " : ", ");
    if (result.ok === false) {
      return { content: result.reason || (arabic ? "الموقع رفض." : "The site refused.") };
    }
    return {
      content: arabic
        ? `تمام، السلة بقت: ${lines}. الإجمالي الفرعي ${cart.subtotalLabel}. تحب نأكد الأوردر؟`
        : `Done. Your cart is now: ${lines}. Subtotal ${cart.subtotalLabel}. Shall we place the order?`,
    };
  }

  // A read has answered: either place the order the visitor asked for, or answer.
  const lastRead = [...results].reverse().find((result) => result.name === readTool);
  if (lastRead) {
    const state = (resultJson(lastRead) || {}).result || {};
    const cart = state.cart || {};
    const version = cart.version ?? 0;
    if (wantsOrder && !wantsAdd && cart.lines && cart.lines.length && findTool(names, "place_demo_order")) {
      const phone = (text.match(/01\d{9}/) || ["01012345678"])[0];
      const nameMatch = text.match(/(?:اسمي|my name is)\s*([^\s،,.]+)/i);
      return {
        toolCall: {
          name: findTool(names, "place_demo_order"),
          arguments: {
            name: nameMatch ? nameMatch[1] : arabic ? "أحمد" : "Ahmed",
            phone,
            fulfillment: /توصيل|deliver/i.test(text) ? "delivery" : "pickup",
            ...(/توصيل|deliver/i.test(text) ? { address: arabic ? "٥ شارع المنصور، السيدة زينب" : "5 El Mansour St, Sayeda Zeinah" } : {}),
            expectedVersion: version,
          },
        },
      };
    }
    if (cart.lines && cart.lines.length) {
      const summary = cart.lines.map((line) => `${line.quantity} × ${line.name} (${line.lineTotalLabel})`).join(arabic ? "، " : ", ");
      return {
        content: arabic
          ? `السلة فيها: ${summary}. الإجمالي الفرعي ${cart.subtotalLabel}. تحب نأكد الأوردر؟`
          : `Your cart has: ${summary}. Subtotal ${cart.subtotalLabel}. Shall we place the order?`,
      };
    }
    if (Array.isArray(state.tonight)) {
      const available = state.tonight.filter((sweet) => sweet.availableTonight);
      const sold = state.tonight.filter((sweet) => !sweet.availableTonight);
      const priceOf = (sweet) => {
        const value = sweet.pricePerKilo ?? sweet.price;
        return arabic ? `${String(value).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)])} ج.م` : `EGP ${value}`;
      };
      const list = available
        .map((sweet) => `${sweet.name} ${priceOf(sweet)} ${arabic ? "للكيلو" : "per kilo"}`)
        .join(arabic ? "، " : ", ");
      const gone = sold.map((sweet) => sweet.name).join(arabic ? "، " : ", ");
      return {
        content: arabic
          ? `النهاردة عندنا: ${list}. ${gone ? `${gone} خلص.` : ""} الطلب بالتليفون ${state.facts?.phone || ""}.`
          : `Today we have: ${list}. ${gone ? `${gone} has run out.` : ""} Order by phone on ${state.facts?.phone || ""}.`,
      };
    }
    const menu = (state.menu || []).slice(0, 3).map((dish) => `${dish.name} ${dish.priceLabel}`).join(arabic ? "، " : ", ");
    return {
      content: arabic
        ? `القائمة فيها ${menu}. فيه كمان شوربة عدس ورز بلبن وكركديه. تحب أضيف حاجة للسلة؟`
        : `The menu has ${menu}, plus lentil soup, rice pudding and hibiscus. Shall I add something to your cart?`,
    };
  }

  // Adding to the cart, in one step, with an id the site published.
  if (wantsAdd && findTool(names, "add_to_cart")) {
    const id = /صغير|small/i.test(text)
      ? "koshary_small"
      : /كبير|large/i.test(text)
        ? "koshary_large"
        : /شوربة|soup/i.test(text)
          ? "lentil_soup"
          : "koshary_medium";
    const quantity = Number((text.match(/\d+/) || ["1"])[0]) || 1;
    return { toolCall: { name: findTool(names, "add_to_cart"), arguments: { id, quantity } } };
  }

  // Everything else starts with the read the instructions ask for.
  if (readTool) {
    return { toolCall: { name: readTool, arguments: {} } };
  }
  return { content: arabic ? "مش لاقي أداة مناسبة." : "I have no suitable tool for that." };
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
