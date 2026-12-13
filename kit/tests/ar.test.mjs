// Tests for the Arabic helpers. Run: node --test kit/tests/
import test from "node:test";
import assert from "node:assert/strict";
import {
  fold,
  formatCount,
  formatMoney,
  normalizeDigits,
  normalizeLetters,
  parseTime,
  stripMarks,
  toArabicDigits,
} from "../ar.mjs";

test("normalizeDigits reads both Arabic digit sets", () => {
  assert.equal(normalizeDigits("٤٥"), "45");
  assert.equal(normalizeDigits("۰۱۲۳"), "0123");
  assert.equal(normalizeDigits("كشري ٥ وسط"), "كشري 5 وسط");
  assert.equal(normalizeDigits("already 42"), "already 42");
  assert.equal(normalizeDigits(null), "");
});

test("toArabicDigits is the display direction", () => {
  assert.equal(toArabicDigits("45"), "٤٥");
  assert.equal(toArabicDigits(2027), "٢٠٢٧");
  assert.equal(toArabicDigits(""), "");
});

test("stripMarks removes tatweel and harakat only", () => {
  assert.equal(stripMarks("كشـــري"), "كشري");
  assert.equal(stripMarks("مُحَمَّد"), "محمد");
  assert.equal(stripMarks("plain"), "plain");
});

test("normalizeLetters folds alef and ya variants for comparison", () => {
  assert.equal(normalizeLetters("أحمد"), "احمد");
  assert.equal(normalizeLetters("إسماعيل"), "اسماعيل");
  assert.equal(normalizeLetters("آمنة"), "امنه");
  assert.equal(normalizeLetters("مصطفى"), "مصطفي");
});

test("fold makes two spellings of the same name compare equal", () => {
  assert.equal(fold("أَحْمَد"), fold("احمد"));
  assert.equal(fold("٥ شارع المنصور"), fold("5 شارع المنصور"));
  assert.equal(fold("  كشري   وسط  "), "كشري وسط");
  assert.equal(fold("Ahmed  Ali"), "ahmed ali");
});

test("parseTime reads a 24-hour time", () => {
  assert.deepEqual(parseTime("19:30"), { ok: true, hhmm: "19:30", minutes: 1170 });
  assert.deepEqual(parseTime("7.30"), { ok: true, hhmm: "07:30", minutes: 450 });
  assert.deepEqual(parseTime("7"), { ok: true, hhmm: "07:00", minutes: 420 });
  assert.deepEqual(parseTime("23:59"), { ok: true, hhmm: "23:59", minutes: 1439 });
});

test("parseTime reads Arabic-Indic digits and Arabic evening words", () => {
  assert.equal(parseTime("٧:٣٠ م").hhmm, "19:30");
  assert.equal(parseTime("٧:٣٠ مساءً").hhmm, "19:30");
  assert.equal(parseTime("٨ بالليل").hhmm, "20:00");
  assert.equal(parseTime("١١ ص").hhmm, "11:00");
  assert.equal(parseTime("12 ص").hhmm, "00:00");
  assert.equal(parseTime("12 م").hhmm, "12:00");
});

test("parseTime reads English meridiem", () => {
  assert.equal(parseTime("7:30 pm").hhmm, "19:30");
  assert.equal(parseTime("7:30 a.m.").hhmm, "07:30");
});

test("parseTime refuses what it cannot trust", () => {
  assert.deepEqual(parseTime("").ok, false);
  assert.deepEqual(parseTime("بعد شوية").ok, false);
  assert.deepEqual(parseTime("13 م").ok, false);
  assert.deepEqual(parseTime("7:75").ok, false);
  assert.deepEqual(parseTime("7 ص م").ok, false);
});

test("formatMoney shows the digits the page uses", () => {
  assert.equal(formatMoney(45, "ar"), "٤٥ ج.م");
  assert.equal(formatMoney(45, "en"), "EGP 45");
  assert.equal(formatMoney(45.4, "en"), "EGP 45");
});

test("formatCount follows the language", () => {
  assert.equal(formatCount(3, "ar"), "٣");
  assert.equal(formatCount(3, "en"), "3");
});
