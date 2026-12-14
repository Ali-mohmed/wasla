// The scripted model the site runs in demo mode: it never calls a real LLM, it reads the
// conversation and picks the next tool call the way a competent model would for these two
// shops, then writes a short answer once the tools have answered.
//
// It is the same decision code the development router uses (`dev/mock-router.mjs`), served
// from the site itself at /api/v1 so a visitor with no model key can still watch the
// assistant work. The page says plainly that these answers come from a scripted model.
//
// Nothing here is secret: the tool names come from the request the runtime sends.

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

/** The dish the visitor named, from the ids the page published, or null. */
function pickDish(menu, text) {
  const folded = text.replace(/[أإآ]/g, "ا");
  return (
    menu.find((item) => item.name && folded.includes(String(item.name).replace(/[أإآ]/g, "ا"))) ||
    menu.find((item) => {
      const tail = String(item.id || "").split("_").pop();
      return tail && folded.includes(tail);
    }) ||
    null
  );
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
    // An add request adds the dish the visitor named, using the id the page published.
    if (wantsAdd && findTool(names, "add_to_cart") && Array.isArray(state.menu) && state.menu.length) {
      const dish = pickDish(state.menu, text);
      if (dish) {
        const quantity = Number((text.match(/\d+/) || ["1"])[0]) || 1;
        return { toolCall: { name: findTool(names, "add_to_cart"), arguments: { id: dish.id, quantity } } };
      }
    }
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
    const dishes = state.menu || [];
    const menu = dishes.slice(0, 3).map((dish) => `${dish.name} ${dish.priceLabel}`).join(arabic ? "، " : ", ");
    // Everything named here comes from the page's own data, so a menu change cannot leave
    // this answer quoting prices or dishes that no longer exist.
    const rest = dishes.slice(3).map((dish) => dish.name).join(arabic ? "، " : ", ");
    const more = rest ? (arabic ? ` وفيه كمان ${rest}.` : ` There is also ${rest}.`) : "";
    return {
      content: arabic
        ? `القائمة فيها ${menu}.${more} تحب أضيف حاجة للسلة؟`
        : `The menu has ${menu}.${more} Shall I add something to your cart?`,
    };
  }

  // Adding to the cart: choose from the dish ids the page itself published. The model
  // never carries its own copy of the menu, so a menu change cannot leave it asking for a
  // dish that no longer exists.
  if (wantsAdd && findTool(names, "add_to_cart")) {
    const read = [...results].reverse().find((result) => result.name === readTool);
    const state = read ? (resultJson(read) || {}).result || {} : null;
    const menu = Array.isArray(state?.menu) ? state.menu : [];
    if (menu.length) {
      const dish = pickDish(menu, text);
      if (!dish) {
        const list = menu.map((item) => `${item.name} ${item.priceLabel}`).join(arabic ? "، " : ", ");
        return {
          content: arabic ? `أنهي طبق تحب تضيفه؟ القائمة فيها ${list}.` : `Which dish should I add? The menu has ${list}.`,
        };
      }
      const quantity = Number((text.match(/\d+/) || ["1"])[0]) || 1;
      return { toolCall: { name: findTool(names, "add_to_cart"), arguments: { id: dish.id, quantity } } };
    }
    // Nothing read yet: read the page, so the next step can choose from real ids.
    if (readTool) {
      return { toolCall: { name: readTool, arguments: {} } };
    }
  }

  // Everything else starts with the read the instructions ask for.
  if (readTool) {
    return { toolCall: { name: readTool, arguments: {} } };
  }
  return { content: arabic ? "مش لاقي أداة مناسبة." : "I have no suitable tool for that." };
}

