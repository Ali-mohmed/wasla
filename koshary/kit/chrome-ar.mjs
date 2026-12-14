/**
 * Arabic for the runtime's own chrome.
 *
 * The runtime (runtime/ui.js) has no message catalogue: its buttons, placeholders and panel
 * labels are English literals. The runtime is a dependency this site copies unchanged, so
 * the site cannot give it a catalogue. What it can do is translate the fixed strings in the
 * page after the runtime draws them, which is what this file does, and only on the Arabic
 * publication.
 *
 * The map is exact-match on purpose. A string the map does not know is left exactly as the
 * runtime wrote it, so a runtime update shows up as English in one place rather than as a
 * wrong translation, and the README lists this as a gap the spec should close properly.
 */

/** The runtime's fixed English strings, and what this page says instead. */
export const CHROME_AR = new Map([
  ["New chat", "محادثة جديدة"],
  ["Send", "إرسال"],
  ["Stop", "إيقاف"],
  ["Type a request…", "اكتب طلبك…"],
  ["Type a request...", "اكتب طلبك…"],
  ["Paste your API key", "الصق مفتاح الـ API"],
  ["AGENTS WORKING FOR YOU", "وكلاء شغالين على طلبك"],
  ["Agents working for you", "وكلاء شغالين على طلبك"],
  ["Agents Working For You", "وكلاء شغالين على طلبك"],
  ["your concierge", "مساعدك"],
  ["Your concierge", "مساعدك"],
  ["Your Concierge", "مساعدك"],
  ["partner network", "شبكة شريكة"],
  ["Partner network", "شبكة شريكة"],
  ["Partner Network", "شبكة شريكة"],
  ["Developer", "مطوّر"],
  ["Execution log", "سجل التنفيذ"],
  ["Export JSON", "تصدير JSON"],
  ["Save and start", "احفظ وابدأ"],
  ["Save setup", "احفظ الإعداد"],
  ["Delete setup", "امسح الإعداد"],
  ["Setup name (optional)", "اسم الإعداد (اختياري)"],
  ["Model (optional)", "الموديل (اختياري)"],
  ["Provider URL (optional)", "عنوان المزوّد (اختياري)"],
  ["Advanced settings (optional)", "إعدادات متقدمة (اختياري)"],
  ["Uses this site's model", "بيستخدم موديل الموقع"],
  ["Uses the configured default", "بيستخدم الافتراضي المتظبط"],
  ["Local model, Google AI Studio, Groq", "موديل محلي، Google AI Studio، Groq"],
  ["Don't have an API key?", "معندكش مفتاح API؟"],
  ["What is an API key and how do I get one?", "إيه هو مفتاح الـ API وإزاي أجيبه؟"],
  ["Saved setups are kept in this browser for this site.", "الإعدادات المحفوظة بتفضل في المتصفح ده للموقع ده."],
  ["Saved setup", "إعداد محفوظ"],
  ["Custom / unsaved", "مخصص / مش محفوظ"],
  ["API key", "مفتاح API"],
  ["Connect with OpenRouter", "اتصل بـ OpenRouter"],
  ["Connect with Otari", "اتصل بـ Otari"],
  ["Free tier", "باقة مجانية"],
  ["Billing may be required", "ممكن يحتاج دفع"],
  ["See what it spends, set a spending limit, or revoke it.", "شوف بيصرف كام، حدّد سقف، أو ألغيه."],
  ["See what it spends, or revoke it.", "شوف بيصرف كام، أو ألغيه."],
  ["Manage this key on OpenRouter", "إدارة المفتاح على OpenRouter"],
  ["Manage this key on Otari", "إدارة المفتاح على Otari"],
  ["Website actions", "إجراءات الموقع"],
  ["or", "أو"],
  ["Agent graph & origins", "شبكة الوكلاء ومصادرها"],
  ["Connected", "متصلة"],
]);

/** Strings the runtime builds from a number, so exact matching cannot reach them. */
const PATTERNS = [
  [/^(\d+) website actions connected$/i, (n) => `إجراءات الموقع المتصلة: ${n}`],
  [/^(\d+) events?$/i, (n) => `الأحداث: ${n}`],
  [/^LLM configured\s*[—–-]\s*awaiting verification$/i, () => "الموديل متظبط، مستني التأكيد"],
  [/^LLM configured$/i, () => "الموديل متظبط"],
  [/^real LLM \((.+)\)$/i, (n) => `موديل حقيقي (${n})`],
  [/^[^\p{L}]*Developer$/u, () => "⚙ مطوّر"],
  [/^In use:\s*(.+)$/i, (n) => `الشغال دلوقتي: ${n}`],
];

/** Translate one string, or return it unchanged. */
function translate(text) {
  const trimmed = text.trim();
  if (!trimmed) {
    return text;
  }
  const direct = CHROME_AR.get(trimmed);
  if (direct) {
    return text.replace(trimmed, direct);
  }
  for (const [pattern, build] of PATTERNS) {
    const match = trimmed.match(pattern);
    if (match) {
      return text.replace(trimmed, build(match[1] || ""));
    }
  }
  return text;
}

/** Translate the fixed strings inside one subtree, in place. */
export function translateChrome(root) {
  if (!root) {
    return;
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    nodes.push(walker.currentNode);
  }
  for (const node of nodes) {
    const next = translate(node.nodeValue);
    if (next !== node.nodeValue) {
      node.nodeValue = next;
    }
  }
  for (const element of root.querySelectorAll("[placeholder]")) {
    const next = translate(element.getAttribute("placeholder"));
    if (next !== element.getAttribute("placeholder")) {
      element.setAttribute("placeholder", next);
    }
  }
  for (const element of root.querySelectorAll("[title]")) {
    const next = translate(element.getAttribute("title"));
    if (next !== element.getAttribute("title")) {
      element.setAttribute("title", next);
    }
  }
}

/**
 * Keep the panel translated as the runtime re-renders it.
 *
 * @param {Element} root The assistant panel (#agent-app).
 * @returns {() => void} A function that stops watching.
 */
export function localizeChrome(root) {
  if (!root) {
    return () => {};
  }
  translateChrome(root);
  let queued = false;
  const observer = new MutationObserver(() => {
    if (queued) {
      return;
    }
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      translateChrome(root);
    });
  });
  observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "title"] });
  return () => observer.disconnect();
}
