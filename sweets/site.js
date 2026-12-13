// Mounts the assistant in the sweets page.
//
// This site has nothing that cannot be undone: the shop takes orders by phone. So there is
// no confirmation dialog here, only the mount, the greeting and the language switch.
import { App } from "./script.js";
import { ChatFollow } from "./chat-follow.js";
import { applyLanguage, currentLang, rememberLanguage, toggleLanguage } from "./kit/i18n.mjs";
import { localizeConsentCards } from "./kit/consent-ar.mjs";
import { META, STRINGS } from "./strings.mjs";

const WORDS = {
  greeting: {
    ar: "أنا مساعد حلواني النيل. أقدر أقولك إيه المتاح النهاردة وأسعاره ومسببات الحساسية، والمواعيد، وإزاي تطلب.",
    en: "I am the Nile Sweets assistant. I can tell you what is available today, the prices, the allergens, the hours, and how to order.",
  },
  needKey: {
    ar: "المساعد محتاج مفتاح مزوّد الذكاء الاصطناعي. ضيفه في «إعدادات الموديل» تحت، أو استخدم «Connect with OpenRouter».",
    en: "The assistant needs your AI provider key. Add it in AI model settings below, or use Connect with OpenRouter.",
  },
  ready: { ar: "المساعد متوصل بالصفحة.", en: "Assistant connected to this page." },
  failed: { ar: "المساعد مش اتحمّل. تقدر تستخدم الصفحة عادي.", en: "The assistant could not load. You can still use the page directly." },
};

export class AssistantMount {
  static engine = null;

  /** Boot the assistant, or leave the page working without it. */
  static async start() {
    const lang = currentLang();
    const status = document.querySelector("#assistant-status");
    const button = document.querySelector("#lang-toggle");
    if (button) {
      button.addEventListener("click", () => toggleLanguage());
    }
    // The English publication lives one folder down, as on the koshary site.
    const siteBase = new URL(lang === "en" ? "./en/" : "./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", new URL("./", import.meta.url)).href,
      });
      AssistantMount.engine = booted.engine;
      ChatFollow.start(document.querySelector("#agent-app"));
      localizeConsentCards(document.querySelector("#agent-app"));
      const needsKey = !booted.engine.mockLLM
        && !booted.engine.publisherFundedLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      status.textContent = needsKey ? WORDS.needKey[lang] : WORDS.ready[lang];
      if (!needsKey) {
        const first = document.querySelector("#ns-msgs .ns-msg.bot");
        if (first) {
          first.textContent = WORDS.greeting[lang];
        }
      }
      return booted.engine;
    } catch (error) {
      status.textContent = WORDS.failed[lang];
      console.error("Assistant startup failed", error);
      return null;
    }
  }
}

if (typeof window !== "undefined") {
  applyLanguage(currentLang(), STRINGS, META);
  App.start();
  await AssistantMount.start();
  rememberLanguage(currentLang());
}
