// Every string the koshary page shows, in both languages, and the two page titles.
/** Every string the page shows, in both languages. */
export const STRINGS = {
  skip: { ar: "تخطَّ إلى القائمة", en: "Skip to the menu" },
  brand: { ar: "كشري الحاج سيد", en: "Koshary Hajj Sayed" },
  brandSub: { ar: "السيدة زينب، القاهرة", en: "Sayeda Zeinah, Cairo" },
  navMenu: { ar: "القائمة", en: "Menu" },
  navOrder: { ar: "طلبك", en: "Your order" },
  navAbout: { ar: "عننا", en: "About" },
  navAsk: { ar: "اسأل", en: "Ask" },
  heroEyebrow: { ar: "من ١٩٧٤ على نفس النار", en: "On the same flame since 1974" },
  heroTitle: { ar: "كشري بالطريقة اللي تعرفها.", en: "Koshary, the way you know it." },
  heroLede: {
    ar: "عدس وارز ومكرونة وصلصة وبصل مقرمش. اطلب من الموقع، أو اسأل المساعد أي حاجة عن المكونات والأسعار والمواعيد.",
    en: "Lentils, rice, pasta, tomato sauce and crisp onions. Order here, or ask the assistant anything about ingredients, prices and hours.",
  },
  demoNote: {
    ar: "موقع تجريبي للعرض فقط: مفيش دفع ولا توصيل حقيقي، والأوردرات محاكاة.",
    en: "A demo site: nothing is paid or delivered, and every order is simulated.",
  },
  menuHeading: { ar: "القائمة", en: "Menu" },
  menuNote: { ar: "كل الأطباق نباتية. الأسعار بالجنيه المصري.", en: "Every dish is vegan. Prices are in Egyptian pounds." },
  cartHeading: { ar: "طلبك", en: "Your order" },
  cartEmpty: { ar: "السلة فاضية. ضيف حاجة من القائمة.", en: "Your cart is empty. Add something from the menu." },
  subtotal: { ar: "الإجمالي الفرعي", en: "Subtotal" },
  deliveryFee: { ar: "التوصيل", en: "Delivery" },
  total: { ar: "الإجمالي", en: "Total" },
  fieldName: { ar: "الاسم", en: "Name" },
  fieldPhone: { ar: "الموبايل", en: "Mobile number" },
  fieldFulfillment: { ar: "استلام ولا توصيل؟", en: "Pickup or delivery?" },
  optPickup: { ar: "استلام من الفرع", en: "Pick up at the shop" },
  optDelivery: { ar: "توصيل", en: "Delivery" },
  fieldAddress: { ar: "العنوان", en: "Address" },
  fieldTime: { ar: "ميعاد الطلب (اختياري)", en: "Order time (optional)" },
  orderDemoNote: {
    ar: "الزر ده بيحاكي الأوردر: مفيش دفع ولا توصيل حقيقي، ومفيش أي بيانات بتتبعت من الصفحة دي لأي مكان.",
    en: "This button simulates the order: nothing is paid or delivered, and nothing you type is sent anywhere from this page.",
  },
  placeOrder: { ar: "اطلب الأوردر (تجريبي)", en: "Place the demo order" },
  aboutHeading: { ar: "عننا", en: "About us" },
  neighborHeading: { ar: "حلويات بعد الأكل", en: "Something sweet after" },
  neighborBody: {
    ar: "إحنا مش بنبيع حلويات. جنبنا «حلواني النيل» وعندهم كنافة وبسبوسة، ومساعدنا يقدر يسأل مساعدهم إيه المتاح النهاردة ويقولك، وبعدها تكمّل الطلب من موقعهم.",
    en: "We do not sell sweets. Nile Sweets next door does, and our assistant can ask their assistant what is available today, then you finish the order on their site.",
  },
  neighborLink: { ar: "حلواني النيل", en: "Nile Sweets" },
  askHeading: { ar: "اسأل كشري الحاج سيد", en: "Ask Koshary Hajj Sayed" },
  askBody: {
    ar: "اسأل عن المكونات والأسعار والمواعيد، أو خلّي المساعد يضيف للسلة ويعمل أوردر تجريبي. وكمان يقدر يسأل مساعد «حلواني النيل» إيه الحلويات المتاحة.",
    en: "Ask about ingredients, prices and opening hours, or let the assistant fill your cart and place a demo order. It can also ask the Nile Sweets assistant what is available.",
  },
  askNote: {
    ar: "رسائلك وبيانات الصفحة بتروح لمزوّد الذكاء الاصطناعي اللي تختاره في الإعدادات تحت. أي حاجة مش ممكن التراجع عنها بتتأكد قبل ما تحصل.",
    en: "Your messages and this page's data go to the LLM provider you choose in the settings below. You confirm anything that cannot be undone before it happens.",
  },
  demoBadge: {
    ar: "وضع العرض: المساعد هنا شغال بموديل مكتوب جوه الموقع، مش ذكاء اصطناعي حقيقي. عشان تستخدم موديل حقيقي، ضيف مفتاحك من «إعدادات الموديل».",
    en: "Demo mode: the assistant here runs on a scripted model served by this site, not a real AI. To use a real model, add your own key in AI model settings.",
  },
  recTitle: { ar: "شوف الشغل الأول", en: "See it working first" },
  recBody: {
    ar: "الفيديو ده تسجيل للشغل الحقيقي على الموقع ده: السؤال، السلة، تأكيد الأوردر، وسؤال محل الحلويات اللي جنبنا. المساعد الحقيقي محتاج مفتاح موديل بتاعك؛ إحنا مش بنحط مفتاحنا في الصفحة.",
    en: "This video is a recording of the real flow on this site: the question, the cart, the order confirmation, and the sweets shop next door answering. The live assistant needs your own model key; we do not put ours on the page.",
  },
  recNote: {
    ar: "مفيش صوت في الفيديو؛ التعليقات مكتوبة بالإنجليزي على الشاشة.",
    en: "No sound. The captions are written on screen, in English.",
  },
  recFallback: {
    ar: "المتصفح مش قادر يشغّل الفيديو.",
    en: "Your browser cannot play this video.",
  },
  settingsSummary: { ar: "⚙ إعدادات الموديل", en: "⚙ AI model settings" },
  startTitle: { ar: "إزاي تشغّل المساعد في نص دقيقة", en: "Start the assistant in half a minute" },
  startStep1: {
    ar: "افتح «إعدادات الموديل» تحت، واضغط «Connect with OpenRouter».",
    en: "Open AI model settings below and press Connect with OpenRouter.",
  },
  startStep2: {
    ar: "وافق على المفتاح في صفحة OpenRouter. المفتاح بيفضل في المتصفح بتاعك، والموقع مش بيدفع حاجة.",
    en: "Approve the key on OpenRouter's page. The key stays in your browser and the site pays nothing.",
  },
  startStep3: {
    ar: "ارجع للصفحة واسأل: «إيه المكونات اللي في الكشري؟»",
    en: "Come back and ask: what is in the koshary?",
  },
  startOpen: { ar: "افتح إعدادات الموديل", en: "Open AI model settings" },
  startEnglish: {
    ar: "لوحة إعدادات المساعد والشات جاية من الـ runtime وهي بالإنجليزي لحد دلوقتي. الصفحة والأزرار والرسايل اللي انت بتشوفها هنا بالعربي.",
    en: "The assistant's settings panel and chat come from the runtime and are still English. The page, its buttons and its messages are not.",
  },
  footLine: {
    ar: "كشري الحاج سيد · ١٢ شارع القصر العيني، السيدة زينب، القاهرة · ٠٢ ٢٧٩٤ ٥٥١٠",
    en: "Koshary Hajj Sayed · 12 El Qasr El Ainy St, Sayeda Zeinah, Cairo · 02 2794 5510",
  },
  footFine: {
    ar: "موقع تجريبي بيوضّح مواصفة الويب الوكيلي المفتوح (MVP Profile 0.3). البيانات والمطعم خياليين.",
    en: "A demo of the Open Agentic Web MVP Profile 0.3. The shop and its data are fictional.",
  },
};

/** Page titles and descriptions, which are not in the document as data-i18n. */
const META = {
  ar: {
    title: "كشري الحاج سيد — طلب أونلاين",
    description:
      "موقع تجريبي لمطعم كشري في القاهرة، مبني على مواصفة الويب الوكيلي المفتوح. اطلب كشري، اسأل المساعد، أو خلّي مساعدك يسأل محل الحلويات اللي جنبنا.",
    toggleLabel: "Switch to English",
    toggleText: "EN",
  },
  en: {
    title: "Koshary Hajj Sayed — order online",
    description:
      "A demo koshary shop in Cairo, built on the Open Agentic Web specification. Order koshary, ask the assistant, or let it ask the sweets shop next door.",
    toggleLabel: "التبديل للعربية",
    toggleText: "ع",
  },
};

export { META };
