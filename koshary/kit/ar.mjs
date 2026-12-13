/**
 * Arabic text helpers for an agentic site.
 *
 * Why this file exists: an Arabic page shows Arabic-Indic digits (٤٥ ج.م) and people
 * type Arabic times (٧:٣٠ م). A model reading the page copies those glyphs back into tool
 * arguments, and a schema that wants 45 or "19:30" then refuses them. Every Arabic
 * publisher hits this. These helpers are the small, tested layer between the two.
 *
 * Nothing here is Arabic-specific magic: it is digit mapping, mark stripping, a fold for
 * comparison, a time parser and two formatters. It is the part of the kit another
 * publisher can copy into their own site.
 */

/** Arabic-Indic digits, as used in Egypt and most of the Arab east. */
const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
/** Eastern Arabic-Indic digits, as used in Iran and parts of the Gulf. */
const EASTERN_ARABIC = "۰۱۲۳۴۵۶۷۸۹";

const TATWEEL = /\u0640/g;
/** Harakat and Quranic marks: fatha through sukun, plus the dagger alef and small marks. */
const MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;
/** Arabic comma, semicolon, question mark and the Arabic full stop. */
const ARABIC_PUNCT = /[\u060C\u061B\u061F\u06D4]/g;

/**
 * Map every Arabic-Indic digit in a string to its ASCII digit.
 *
 * @param {string} text Any text, possibly mixing scripts.
 * @returns {string} The same text with ٠-٩ and ۰-۹ replaced by 0-9.
 */
export function normalizeDigits(text) {
  return String(text ?? "").replace(/[٠-٩۰-۹]/g, (d) => {
    const i = ARABIC_INDIC.indexOf(d);
    return String(i >= 0 ? i : EASTERN_ARABIC.indexOf(d));
  });
}

/**
 * Map ASCII digits in a string to Arabic-Indic digits, for display in Arabic.
 *
 * @param {string|number} value A number or text with digits.
 * @returns {string} The text with 0-9 replaced by ٠-٩.
 */
export function toArabicDigits(value) {
  return String(value ?? "").replace(/[0-9]/g, (d) => ARABIC_INDIC[Number(d)]);
}

/**
 * Remove the marks that change a word's shape without changing its meaning: tatweel
 * (the kashida a writer stretches a word with) and harakat.
 *
 * @param {string} text Any Arabic text.
 * @returns {string} The text without tatweel or harakat.
 */
export function stripMarks(text) {
  return String(text ?? "").replace(TATWEEL, "").replace(MARKS, "");
}

/**
 * Make the alef and ya variants comparable: أ إ آ ٱ become ا, ى becomes ي, ة becomes ه.
 * This is for matching only. Never show the result to a visitor.
 *
 * @param {string} text Any Arabic text.
 * @returns {string} The text with the variants folded to their base letters.
 */
export function normalizeLetters(text) {
  return String(text ?? "")
    .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647");
}

/**
 * Fold text for comparison or search: digits to ASCII, marks off, letters normalized,
 * punctuation and repeated spaces collapsed, Latin lowercased.
 *
 * @param {string} text Any text.
 * @returns {string} A comparable form. Not for display.
 */
export function fold(text) {
  return normalizeLetters(stripMarks(normalizeDigits(text)))
    .replace(ARABIC_PUNCT, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Morning words, and the shapes people actually type. */
const AM = /(^|\s)(ص|صباح|صباحاً|صباحا|الصبح|am|a\.m\.?)(\s|$)/i;
/** Evening words, and the shapes people actually type. */
const PM = /(^|\s)(م|مساء|مساءً|مساءا|بالليل|بعد\s*الضهر|بعد\s*الظهر|pm|p\.m\.?)(\s|$)/i;

/**
 * Read a time the way an Egyptian visitor types it, and return 24-hour "HH:MM".
 *
 * Accepts ١٩:٣٠, 7:30 pm, ٧:٣٠ م, 7.30, 7, ٧ بالليل. A bare hour is read on the 24-hour
 * clock, so "19" is 19:00 and "7" is 07:00. With a morning or evening word, the hour
 * must be 1-12.
 *
 * @param {string} text What the visitor typed.
 * @returns {{ok: true, hhmm: string, minutes: number} | {ok: false, reason: string}}
 */
export function parseTime(text) {
  const raw = String(text ?? "").trim();
  if (!raw) {
    return { ok: false, reason: "empty" };
  }
  const digits = normalizeDigits(raw);
  const match = digits.match(/(\d{1,2})\s*[:.\u066B\u066C]?\s*(\d{2})?/);
  if (!match) {
    return { ok: false, reason: "no_time" };
  }
  let hour = Number(match[1]);
  const minute = match[2] === undefined ? 0 : Number(match[2]);
  if (minute > 59) {
    return { ok: false, reason: "bad_minutes" };
  }
  const isAm = AM.test(digits);
  const isPm = PM.test(digits);
  if (isAm && isPm) {
    return { ok: false, reason: "ambiguous" };
  }
  if (isAm || isPm) {
    if (hour < 1 || hour > 12) {
      return { ok: false, reason: "bad_hour" };
    }
    if (isPm && hour !== 12) {
      hour += 12;
    }
    if (isAm && hour === 12) {
      hour = 0;
    }
  } else if (hour > 23) {
    return { ok: false, reason: "bad_hour" };
  }
  const hhmm = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  return { ok: true, hhmm, minutes: hour * 60 + minute };
}

/**
 * Format money the way the page shows it, so the model can quote it back verbatim.
 *
 * @param {number} amount Whole Egyptian pounds.
 * @param {string} lang "ar" or "en".
 * @returns {string} "٤٥ ج.م" in Arabic, "EGP 45" in English.
 */
export function formatMoney(amount, lang = "ar") {
  const n = Math.round(Number(amount) || 0);
  return lang === "en" ? `EGP ${n}` : `${toArabicDigits(n)} ج.م`;
}

/**
 * Format a count with the digits the page uses.
 *
 * @param {number} n A whole number.
 * @param {string} lang "ar" or "en".
 * @returns {string} The number in the language's digits.
 */
export function formatCount(n, lang = "ar") {
  return lang === "en" ? String(n) : toArabicDigits(n);
}
