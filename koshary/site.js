// Mounts the assistant in the koshary page. Load it with <script type="module" src="site.js">.
// The page needs the mount markup from the assistant section of index.html.
//
// Two things happen here that a plain site does not need, and both are the point of this
// site:
//   1. The language toggle switches which *published network* the runtime runs. Arabic is
//      the site's own publication (agent-manifest.json); English is a second publication
//      of the same graph (/en/agent-manifest.json). The runtime always runs the first
//      network in a manifest (runtime/engine.js), so one manifest per language is how the
//      same graph is published twice.
//   2. The confirmation dialog and the greeting are this site's own, so they are Arabic
//      and right-to-left. The runtime's consent card for a partner site is English; the
//      kit adds an Arabic heading above it rather than hiding the English.
import { App } from "./script.js";
import { ChatFollow } from "./chat-follow.js";
import { applyLanguage, currentLang, rememberLanguage, toggleLanguage } from "./kit/i18n.mjs";
import { localizeConsentCards } from "./kit/consent-ar.mjs";
import { localizeChrome } from "./kit/chrome-ar.mjs";
import { META, STRINGS } from "./strings.mjs";

/** The words the site itself says around the assistant, in both languages. */
const WORDS = {
  greeting: {
    ar: "أنا مساعد كشري الحاج سيد. أقدر أقولك على المكونات والأسعار والمواعيد، وأضيف للسلة، وأعمل أوردر تجريبي. وكمان أقدر أسأل «حلواني النيل» إيه الحلويات المتاحة النهاردة.",
    en: "I am the Koshary Hajj Sayed assistant. I can tell you about ingredients, prices and opening hours, fill your cart and place a demo order. I can also ask Nile Sweets what they have available today.",
  },
  dialog: {
    place_demo_order: {
      ar: {
        title: "نأكد الأوردر التجريبي؟",
        sentence: "هنعمل الأوردر التجريبي ده. محاكاة: مفيش دفع ولا أكل ولا توصيل حقيقي.",
        confirm: "أكد الأوردر",
        decline: "مش دلوقتي",
      },
      en: {
        title: "Place this demo order?",
        sentence: "We will place this demo order. It is simulated: nothing is paid, cooked or delivered.",
        confirm: "Place the demo order",
        decline: "Not now",
      },
    },
  },
  labels: {
    items: { ar: "الأطباق", en: "Dishes" },
    total: { ar: "الإجمالي", en: "Total" },
    name: { ar: "الاسم", en: "Name" },
    phone: { ar: "الموبايل", en: "Mobile" },
    destination: { ar: "الاستلام", en: "Collection" },
    when: { ar: "الميعاد", en: "When" },
    technical: { ar: "التفاصيل التقنية", en: "Technical details" },
  },
  status: {
    needKey: {
      ar: "المساعد محتاج مفتاح مزوّد الذكاء الاصطناعي. ضيفه في «إعدادات الموديل» تحت، أو استخدم «Connect with OpenRouter».",
      en: "The assistant needs your AI provider key. Add it in AI model settings below, or use Connect with OpenRouter.",
    },
    ready: { ar: "المساعد متوصل بالصفحة.", en: "Assistant connected to this page." },
    failed: {
      ar: "المساعد مش اتحمّل. تقدر تستخدم الصفحة عادي.",
      en: "The assistant could not load. You can still use the page directly.",
    },
  },
};

/** Boots the browser runtime in the page's assistant section. */
export class AssistantMount {
  /** The runtime engine, once booted. */
  static engine = null;

  /** Boot the assistant, or leave the page working without it. */
  static async start() {
    const lang = currentLang();
    AssistantMount.wireLanguageToggle();
    AssistantMount.wireStartCard();
    const status = document.querySelector("#assistant-status");
    // The English publication lives one folder down: /en/agent-manifest.json.
    const siteBase = new URL(lang === "en" ? "./en/" : "./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", new URL("./", import.meta.url)).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      ChatFollow.start(document.querySelector("#agent-app"));
      localizeConsentCards(document.querySelector("#agent-app"));
      if (lang === "ar") {
        // The runtime's own chrome is English literals; on the Arabic publication the page
        // translates the fixed ones as it draws them. See kit/chrome-ar.mjs.
        localizeChrome(document.querySelector("#agent-app"));
      }
      const needsKey = AssistantMount.needsKey(booted.engine);
      status.textContent = needsKey ? WORDS.status.needKey[lang] : WORDS.status.ready[lang];
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      status.textContent = WORDS.status.failed[lang];
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /** True when the chat cannot answer until the visitor brings a key. */
  static needsKey(engine) {
    return !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === "demo");
  }

  /** Replace the runtime's general first message with this site's greeting. */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = WORDS.greeting[currentLang()];
    }
  }

  /** The Arabic "how to start" card opens the runtime's own settings panel. */
  static wireStartCard() {
    const button = document.querySelector("#open-settings");
    const details = document.querySelector("#assistant-settings");
    if (!button || !details) {
      return;
    }
    button.addEventListener("click", () => {
      details.open = true;
      details.scrollIntoView({ block: "center", behavior: "smooth" });
      const first = details.querySelector("select, input, button");
      if (first) {
        first.focus();
      }
    });
  }

  /** The language toggle: same graph, other publication, so the page reloads. */
  static wireLanguageToggle() {
    const button = document.querySelector("#lang-toggle");
    if (!button) {
      return;
    }
    button.addEventListener("click", () => {
      toggleLanguage();
    });
  }

  /**
   * Ask the visitor to confirm an action before it runs. This page's own actions get this
   * site's Arabic dialog; anything else, such as a partner site's action, gets the
   * runtime's dialog, which names the partner's origin.
   */
  static async review(items) {
    const lang = currentLang();
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && WORDS.dialog[item.action]) {
          throw new Error(
            lang === "ar"
              ? "مفيش حاجة اتنفذت. الأوردر محتاج تأكيد لوحده، فاطلبه في رسالة لوحده."
              : `Nothing ran. "${WORDS.dialog[item.action].en.confirm}" needs its own confirmation, so ask for it on its own.`,
          );
        }
      }
    }
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && WORDS.dialog[items[0].action]) {
      const content = AssistantMount.dialogContent(items[0], lang);
      if (content.refusal) {
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content, lang));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  /** Ask the visitor, with the runtime's card, whether to contact a partner site. */
  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    const decision = await answer;
    AssistantMount.keepFocusInChat();
    return decision;
  }

  /** What the dialog says for one action: words, readable details, the exact call. */
  static dialogContent(item, lang) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments, lang) || {};
    } catch (error) {
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...WORDS.dialog[item.action][lang],
      details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
      technical: WORDS.labels.technical[lang],
    };
  }

  /**
   * The readable details of an order, from the same read-only check the order runs, so no
   * rule is copied here. A refused check becomes {refusal}, and then no dialog opens.
   */
  static reviewDetails(action, args, lang) {
    if (action !== "place_demo_order") {
      return {};
    }
    const check = App.page.checkOrder(args);
    if (!check.ok) {
      return { refusal: check.reason };
    }
    const lines = check.items.map((line) => `${line.quantity} × ${line.name} (${line.lineTotalLabel})`);
    return {
      [WORDS.labels.items[lang]]: lines.join("، "),
      [WORDS.labels.total[lang]]: check.totalLabel,
      [WORDS.labels.name[lang]]: check.name,
      [WORDS.labels.phone[lang]]: check.phone,
      [WORDS.labels.destination[lang]]: check.destination,
      [WORDS.labels.when[lang]]: check.when,
    };
  }

  /** Open the confirmation dialog. */
  static openDialog(content, lang, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);
    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    }
    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = content.technical;
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    if (!entries.length) {
      exact.open = true;
    }
    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
    return dialog;
  }

  /** Remove the closed dialog and report the choice. */
  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  /** Put focus back in the chat when a dialog left it on the page body. */
  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

// Boot the page, and the assistant only in a browser.
if (typeof window !== "undefined") {
  // The language goes on the document before the page renders, because the page reads
  // documentElement.lang to choose its words.
  applyLanguage(currentLang(), STRINGS, META);
  App.start();
  await AssistantMount.start();
  rememberLanguage(currentLang());
}
