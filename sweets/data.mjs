// حلواني النيل — the sweets shop's data. One module, imported by the page and by the
// bridge, so what a visitor sees and what a partner site's assistant reads cannot drift.

/** Tonight's sweets. Prices are per kilo, in whole Egyptian pounds. */
export const SWEETS = [
  {
    id: "konafa",
    name: { ar: "كنافة بالمكسرات", en: "Konafa with nuts" },
    price: 320,
    unit: { ar: "الكيلو", en: "per kilo" },
    desc: {
      ar: "كنافة ناعمة بالسمن البلدي وجوز الهند والمكسرات، تتقدم سخنة.",
      en: "Fine konafa with ghee, coconut and nuts, served hot.",
    },
    allergens: { ar: ["ألبان", "مكسرات", "جلوتين"], en: ["dairy", "nuts", "gluten"] },
    availableTonight: true,
  },
  {
    id: "basbousa",
    name: { ar: "بسبوسة باللبن", en: "Basbousa with milk" },
    price: 180,
    unit: { ar: "الكيلو", en: "per kilo" },
    desc: {
      ar: "سميد باللبن والقطر، مقطعة مربعات.",
      en: "Semolina with milk and syrup, cut into squares.",
    },
    allergens: { ar: ["ألبان", "جلوتين"], en: ["dairy", "gluten"] },
    availableTonight: true,
  },
  {
    id: "baklava",
    name: { ar: "بقلاوة بالفستق", en: "Pistachio baklava" },
    price: 460,
    unit: { ar: "الكيلو", en: "per kilo" },
    desc: {
      ar: "طبقات رقيقة فستق حلبي وقطر خفيف.",
      en: "Thin layers with pistachio and light syrup.",
    },
    allergens: { ar: ["مكسرات", "جلوتين"], en: ["nuts", "gluten"] },
    availableTonight: false,
  },
  {
    id: "rice_with_milk",
    name: { ar: "رز بلبن بالقرفة", en: "Rice pudding with cinnamon" },
    price: 90,
    unit: { ar: "الكيلو", en: "per kilo" },
    desc: { ar: "بالقرفة، بيتقدم بارد.", en: "With cinnamon, served cold." },
    allergens: { ar: ["ألبان"], en: ["dairy"] },
    availableTonight: true,
  },
];

/** The shop's public facts. */
export const FACTS = {
  address: {
    ar: "١٤ شارع القصر العيني، السيدة زينب، القاهرة — على بعد دقيقتين من كشري الحاج سيد",
    en: "14 El Qasr El Ainy St, Sayeda Zeinah, Cairo — two minutes from Koshary Hajj Sayed",
  },
  phone: { ar: "٠٢ ٢٧٩٤ ٥٥٢٢", en: "02 2794 5522" },
  hours: {
    ar: "من ١٠ الصبح لحد ١ بالليل، كل يوم.",
    en: "10:00 to 01:00, every day.",
  },
  ordering: {
    ar: "الطلب بالتليفون أو من الفرع. مفيش دفع أونلاين ومفيش توصيل من الموقع.",
    en: "Order by phone or at the shop. No online payment and no delivery from this site.",
  },
  cannot: {
    ar: [
      "مفيش طلب أونلاين ولا دفع بالكارت.",
      "مفيش توصيل من الموقع؛ التوصيل بيتظبط بالتليفون.",
      "البقلاوة مش متاحة النهاردة.",
    ],
    en: [
      "No online ordering and no card payment.",
      "No delivery through this site; arrange it by phone.",
      "The baklava is not available today.",
    ],
  },
};
