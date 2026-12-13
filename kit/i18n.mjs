/**
 * The language switch, as a small reusable module.
 *
 * A site that publishes its agent network in two languages needs three things, and this
 * module is all three:
 *   1. every page string in one place, keyed by a data-i18n attribute;
 *   2. the document's lang and dir set together, so the page is genuinely right-to-left
 *      rather than left-to-right with Arabic text in it;
 *   3. a remembered choice, and a shareable address (?lang=en) so a link can open the
 *      English door directly.
 *
 * It does not import the site. The site calls applyLanguage() and then renders itself.
 */

const STORE_KEY = "wasla-lang";

/**
 * The language this page should show: ?lang= first, then the remembered choice, then Arabic.
 *
 * @returns {"ar"|"en"} The language.
 */
export function currentLang() {
  try {
    const param = new URLSearchParams(location.search).get("lang");
    if (param === "en" || param === "ar") {
      return param;
    }
    const saved = localStorage.getItem(STORE_KEY);
    if (saved === "en" || saved === "ar") {
      return saved;
    }
  } catch {
    // A page without storage still works; it just cannot remember.
  }
  return "ar";
}

/**
 * Remember the visitor's choice for the next page they open on this site.
 *
 * @param {"ar"|"en"} lang The language.
 */
export function rememberLanguage(lang) {
  try {
    localStorage.setItem(STORE_KEY, lang);
  } catch {
    // Nothing to do: the address still carries ?lang=.
  }
}

/**
 * Switch language by loading the other publication. The cart lives in sessionStorage, so
 * it survives the reload; the chat starts fresh, because it runs the other network.
 */
export function toggleLanguage() {
  const next = currentLang() === "ar" ? "en" : "ar";
  rememberLanguage(next);
  const url = new URL(location.href);
  url.searchParams.set("lang", next);
  location.assign(url.toString());
}

/**
 * Put the page into one language: the document's lang and dir, every data-i18n string,
 * the title and description, and the toggle's own label.
 *
 * @param {"ar"|"en"} lang The language to show.
 * @param {object} strings The site's own dictionary: key -> {ar, en}.
 * @param {object} meta The site's titles: {ar: {title, description, toggleLabel, toggleText}, en: {...}}.
 */
export function applyLanguage(lang, strings = {}, meta = {}) {
  const code = lang === "en" ? "en" : "ar";
  document.documentElement.lang = code;
  document.documentElement.dir = code === "ar" ? "rtl" : "ltr";
  for (const node of document.querySelectorAll("[data-i18n]")) {
    const key = node.getAttribute("data-i18n");
    const entry = strings[key];
    if (entry && entry[code]) {
      node.textContent = entry[code];
    }
  }
  const page = meta[code];
  if (page) {
    if (page.title) {
      document.title = page.title;
    }
    const description = document.querySelector('meta[name="description"]');
    if (description && page.description) {
      description.setAttribute("content", page.description);
    }
    const toggle = document.querySelector("#lang-toggle");
    if (toggle) {
      if (page.toggleLabel) {
        toggle.setAttribute("aria-label", page.toggleLabel);
      }
      const span = toggle.querySelector("span");
      if (span && page.toggleText) {
        span.textContent = page.toggleText;
      }
    }
  }
}

/**
 * One string in one language, for code that builds text.
 *
 * @param {object} strings The site's dictionary.
 * @param {string} key A key from it.
 * @param {"ar"|"en"} lang The language.
 * @returns {string} The string, or the key when it is missing.
 */
export function t(strings, key, lang = currentLang()) {
  const entry = strings[key];
  return entry ? entry[lang] || entry.ar : key;
}
