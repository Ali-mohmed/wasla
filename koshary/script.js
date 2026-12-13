// The page object for كشري الحاج سيد. It owns the menu, the cart and the demo order, and
// both the page's own buttons and the assistant call the same methods on it, so there is
// one set of rules.
//
// Load it with <script type="module"> so it can export App. site-actions.js imports this
// same URL, which is what keeps one page state instead of two.
import { fold, formatCount, formatMoney, normalizeDigits, parseTime, toArabicDigits } from "./kit/ar.mjs";

/** The menu. Prices are whole Egyptian pounds. */
export const MENU = [
  {
    id: "koshary_small",
    name: { ar: "كشري صغير", en: "Small koshary" },
    price: 40,
    desc: {
      ar: "أرز وعدس ومكرونة، صلصة طماطم، وبصل مقرمش.",
      en: "Rice, lentils and pasta with tomato sauce and crisp fried onions.",
    },
    tags: { ar: ["نباتي"], en: ["vegan"] },
    allergens: { ar: ["جلوتين", "بقوليات"], en: ["gluten", "legumes"] },
  },
  {
    id: "koshary_medium",
    name: { ar: "كشري وسط", en: "Medium koshary" },
    price: 50,
    desc: {
      ar: "نفس المكونات، طبق أكبر، وصلصة زيادة على جنب.",
      en: "The same dish, a bigger bowl, with extra sauce on the side.",
    },
    tags: { ar: ["نباتي"], en: ["vegan"] },
    allergens: { ar: ["جلوتين", "بقوليات"], en: ["gluten", "legumes"] },
  },
  {
    id: "koshary_large",
    name: { ar: "كشري كبير", en: "Large koshary" },
    price: 65,
    desc: {
      ar: "الطبق الكبير، بصل مقرمش زيادة، وممكن تاكله مع حد.",
      en: "The big bowl, extra fried onions, enough to share.",
    },
    tags: { ar: ["نباتي"], en: ["vegan"] },
    allergens: { ar: ["جلوتين", "بقوليات"], en: ["gluten", "legumes"] },
  },
  {
    id: "lentil_soup",
    name: { ar: "شوربة عدس", en: "Lentil soup" },
    price: 30,
    desc: {
      ar: "عدس أصفر بالكمون والليمون، من غير مكرونة.",
      en: "Yellow lentils with cumin and lemon, no pasta.",
    },
    tags: { ar: ["نباتي", "من غير جلوتين"], en: ["vegan", "gluten free"] },
    allergens: { ar: ["بقوليات"], en: ["legumes"] },
  },
  {
    id: "rice_pudding",
    name: { ar: "رز بلبن", en: "Rice pudding" },
    price: 25,
    desc: {
      ar: "رز باللبن بالقرفة، بارد.",
      en: "Rice pudding with cinnamon, served cold.",
    },
    tags: { ar: ["حلو"], en: ["dessert"] },
    allergens: { ar: ["ألبان"], en: ["dairy"] },
  },
  {
    id: "hibiscus",
    name: { ar: "كركديه", en: "Hibiscus" },
    price: 15,
    desc: {
      ar: "كركديه بارد أو سخن، على حسب الطلب.",
      en: "Hibiscus, cold or hot, as you like it.",
    },
    tags: { ar: ["نباتي", "من غير جلوتين"], en: ["vegan", "gluten free"] },
    allergens: { ar: [], en: [] },
  },
];

/** What the site is, in both languages. One source: the HTML is rendered from this. */
export const FACTS = {
  address: {
    ar: "١٢ شارع القصر العيني، السيدة زينب، القاهرة",
    en: "12 El Qasr El Ainy St, Sayeda Zeinah, Cairo",
  },
  phone: { ar: "٠٢ ٢٧٩٤ ٥٥١٠", en: "02 2794 5510" },
  hours: {
    ar: "كل يوم من ١١ الصبح لحد ١٢ بالليل. الجمعة بنفتح ٢ الضهر.",
    en: "Daily 11:00 to midnight. On Friday we open at 14:00.",
  },
  delivery: {
    ar: "التوصيل ١٥ ج.م، وأقل أوردر للتوصيل ٦٠ ج.م، للسيدة زينب والمناطق اللي حواليها.",
    en: "Delivery is EGP 15, with a EGP 60 minimum, to Sayeda Zeinah and nearby streets.",
  },
  payment: {
    ar: "كاش بس عند الاستلام. مفيش دفع أونلاين.",
    en: "Cash on pickup or delivery only. No online payment.",
  },
  cannot: {
    ar: [
      "مفيش حجز ترابيزات، المكان كله تيك أواي.",
      "مفيش تتبع للأوردر بعد ما يطلع.",
      "مفيش كوبونات ولا عروض.",
      "المطبخ مش منفصل، فمش بنقدر نضمن طلب من غير أثر مكسرات أو جلوتين.",
    ],
    en: [
      "No table bookings; the shop is takeaway only.",
      "No order tracking once the order leaves.",
      "No coupons or discount codes.",
      "One shared kitchen, so we cannot promise a nut-free or gluten-free order.",
    ],
  },
};

/** Delivery and opening rules the site enforces itself. */
const DELIVERY_FEE = 15;
const DELIVERY_MINIMUM = 60;
const OPEN_FROM = 11 * 60; // 11:00
const OPEN_UNTIL = 24 * 60; // midnight
const FRIDAY_OPEN_FROM = 14 * 60; // 14:00 on Friday
const PHONE = /^01[0125]\d{8}$/;

/** The page's own class. App.page is the one instance the whole site uses. */
export class App {
  /** The single page object, set once the document is ready. */
  static page = null;

  /** Wire the page up and render it. */
  static start() {
    App.page = new Page();
    App.page.mount();
    App.page.render();
  }
}

/** The live page: cart state, the form, the receipt and the rendering. */
class Page {
  constructor() {
    /** id -> quantity */
    this.cart = new Map();
    /** Bumped on every cart change, so a confirmation cannot act on a cart the visitor changed. */
    this.version = 0;
    /** The last demo order in this tab, or null. */
    this.lastOrder = null;
    /** How many demo orders this tab has placed, for the order number. */
    this.orderCount = 0;
    // The cart survives a reload, because switching language loads the other publication
    // of the same graph and must not throw away what the visitor picked.
    this.restore();
  }

  /** Read the cart this tab kept, if any. */
  restore() {
    try {
      const saved = JSON.parse(sessionStorage.getItem("wasla-cart") || "null");
      if (!saved || !Array.isArray(saved.lines)) {
        return;
      }
      for (const [id, quantity] of saved.lines) {
        if (this.dish(id) && Number.isInteger(quantity) && quantity > 0) {
          this.cart.set(id, quantity);
        }
      }
      this.version = Number.isInteger(saved.version) ? saved.version : 0;
      this.orderCount = Number.isInteger(saved.orderCount) ? saved.orderCount : 0;
      this.lastOrder = saved.lastOrder || null;
    } catch {
      // A tab with no storage, or a stale value, just starts empty.
    }
  }

  /** Keep the cart for the next page this tab loads. */
  persist() {
    try {
      sessionStorage.setItem(
        "wasla-cart",
        JSON.stringify({
          lines: [...this.cart.entries()],
          version: this.version,
          orderCount: this.orderCount,
          lastOrder: this.lastOrder,
        }),
      );
    } catch {
      // Nothing to do: the page still works without storage.
    }
  }

  /** The language the page is showing: "ar" or "en". */
  get lang() {
    return document.documentElement.lang === "en" ? "en" : "ar";
  }

  /** The menu ids, for a schema's enum. */
  catalogIds() {
    return MENU.map((dish) => dish.id);
  }

  /** Find a dish by id. */
  dish(id) {
    return MENU.find((item) => item.id === id) || null;
  }

  /** This language's text for a {ar, en} pair. */
  text(pair) {
    return pair[this.lang] ?? pair.ar;
  }

  // ------------------------------------------------------------------ state

  /**
   * The page's data as plain JSON. The assistant's read action returns exactly this, and
   * the page itself renders from the same objects, so the two cannot drift.
   */
  getState() {
    const lang = this.lang;
    const now = new Date();
    const lines = this.cartLines();
    return {
      language: lang,
      today: {
        iso: isoDate(now),
        weekday: now.toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { weekday: "long" }),
        weekdayIndex: now.getDay(),
        now: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
        nowLabel: now.toLocaleTimeString(lang === "ar" ? "ar-EG" : "en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
      menu: MENU.map((dish) => ({
        id: dish.id,
        name: this.text(dish.name),
        price: dish.price,
        priceLabel: formatMoney(dish.price, lang),
        description: this.text(dish.desc),
        tags: dish.tags[lang],
        allergens: dish.allergens[lang],
      })),
      cart: {
        version: this.version,
        lines,
        itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
        subtotal: this.subtotal(),
        subtotalLabel: formatMoney(this.subtotal(), lang),
      },
      lastOrder: this.lastOrder,
      facts: {
        address: this.text(FACTS.address),
        phone: this.text(FACTS.phone),
        hours: this.text(FACTS.hours),
        delivery: this.text(FACTS.delivery),
        payment: this.text(FACTS.payment),
        cannot: FACTS.cannot[lang],
        deliveryFee: DELIVERY_FEE,
        deliveryFeeLabel: formatMoney(DELIVERY_FEE, lang),
        deliveryMinimum: DELIVERY_MINIMUM,
        deliveryMinimumLabel: formatMoney(DELIVERY_MINIMUM, lang),
        neighbor: this.neighbor(),
      },
    };
  }

  /** The neighbouring sweets shop, with the link the page actually uses. */
  neighbor() {
    const link = document.querySelector("#neighbor-link");
    return {
      name: this.lang === "ar" ? "حلواني النيل" : "Nile Sweets",
      href: link ? link.getAttribute("href") : "",
    };
  }

  /** The cart as plain lines with their line totals. */
  cartLines() {
    const lang = this.lang;
    const lines = [];
    for (const [id, quantity] of this.cart) {
      const dish = this.dish(id);
      if (!dish || quantity <= 0) {
        continue;
      }
      lines.push({
        id,
        name: this.text(dish.name),
        quantity,
        unitPrice: dish.price,
        unitPriceLabel: formatMoney(dish.price, lang),
        lineTotal: dish.price * quantity,
        lineTotalLabel: formatMoney(dish.price * quantity, lang),
      });
    }
    return lines;
  }

  /** The cart's subtotal in pounds. */
  subtotal() {
    return this.cartLines().reduce((sum, line) => sum + line.lineTotal, 0);
  }

  // -------------------------------------------------------------- operations

  /**
   * Add a quantity of one dish, keeping the rest of the cart.
   *
   * @param {string} id A menu id.
   * @param {number} quantity How many to add, 1 to 99.
   * @returns {object} The new cart, or {ok: false, reason, field}.
   */
  addItem(id, quantity) {
    const dish = this.dish(id);
    if (!dish) {
      return this.refuse("unknown_item", "id");
    }
    const amount = Number(quantity);
    if (!Number.isInteger(amount) || amount < 1 || amount > 99) {
      return this.refuse("bad_quantity", "quantity");
    }
    const next = (this.cart.get(id) || 0) + amount;
    if (next > 99) {
      return this.refuse("too_many", "quantity");
    }
    this.cart.set(id, next);
    this.version += 1;
    this.persist();
    this.renderCart();
    return { ok: true, cart: this.cartState() };
  }

  /**
   * Set exact quantities. 0 removes a line. Every line is checked before any changes.
   *
   * @param {Array<{id: string, quantity: number}>} items The lines to change.
   * @returns {object} The new cart, or {ok: false, reason, field}.
   */
  setQuantities(items) {
    if (!Array.isArray(items) || items.length === 0) {
      return this.refuse("no_items", "items");
    }
    const next = new Map(this.cart);
    for (const line of items) {
      const dish = this.dish(line && line.id);
      const quantity = Number(line && line.quantity);
      if (!dish) {
        return this.refuse("unknown_item", "items");
      }
      if (!Number.isInteger(quantity) || quantity < 0 || quantity > 99) {
        return this.refuse("bad_quantity", "items");
      }
      if (quantity === 0) {
        next.delete(line.id);
      } else {
        next.set(line.id, quantity);
      }
    }
    this.cart = next;
    this.version += 1;
    this.persist();
    this.renderCart();
    return { ok: true, cart: this.cartState() };
  }

  /**
   * Check an order without changing anything. The confirmation dialog calls this first,
   * and placeOrder() calls it again, so the dialog and the order cannot disagree.
   *
   * @param {object} args name, phone, fulfillment, address, orderTime, expectedVersion.
   * @returns {object} The checked order, or {ok: false, reason, field}.
   */
  checkOrder(args = {}) {
    const lang = this.lang;
    const lines = this.cartLines();
    if (lines.length === 0) {
      return this.refuse("empty_cart", "cart");
    }
    if (Number(args.expectedVersion) !== this.version) {
      return this.refuse("stale_cart", "expectedVersion");
    }
    const name = String(args.name ?? "").replace(/\s+/g, " ").trim();
    if (name.length < 2 || name.length > 80) {
      return this.refuse("bad_name", "name");
    }
    const phoneDigits = normalizeDigits(String(args.phone ?? "")).replace(/[\s\-()]/g, "");
    if (!PHONE.test(phoneDigits)) {
      return this.refuse("bad_phone", "phone");
    }
    const fulfillment = args.fulfillment === "delivery" ? "delivery" : args.fulfillment === "pickup" ? "pickup" : "";
    if (!fulfillment) {
      return this.refuse("bad_fulfillment", "fulfillment");
    }
    const address = String(args.address ?? "").replace(/\s+/g, " ").trim();
    if (fulfillment === "delivery" && fold(address).length < 8) {
      return this.refuse("bad_address", "address");
    }
    const subtotal = this.subtotal();
    if (fulfillment === "delivery" && subtotal < DELIVERY_MINIMUM) {
      return this.refuse("below_minimum", "cart");
    }
    const when = this.checkWhen(args.orderTime);
    if (!when.ok) {
      return when;
    }
    const fee = fulfillment === "delivery" ? DELIVERY_FEE : 0;
    return {
      ok: true,
      items: lines,
      name,
      phone: phoneDigits,
      fulfillment,
      address: fulfillment === "delivery" ? address : "",
      subtotal,
      subtotalLabel: formatMoney(subtotal, lang),
      deliveryFee: fee,
      deliveryFeeLabel: formatMoney(fee, lang),
      total: subtotal + fee,
      totalLabel: formatMoney(subtotal + fee, lang),
      when: when.label,
      whenHhmm: when.hhmm,
      destination: fulfillment === "delivery" ? this.destinationLabel(address) : this.pickupLabel(),
      version: this.version,
    };
  }

  /**
   * Check a requested time against the clock and today's opening hours.
   *
   * @param {string} orderTime What the visitor typed, or empty for as soon as possible.
   * @returns {{ok: true, hhmm: string, label: string} | {ok: false, reason: string, field: string}}
   */
  checkWhen(orderTime) {
    const lang = this.lang;
    const now = new Date();
    const typed = String(orderTime ?? "").trim();
    if (!typed) {
      const opening = this.openingMinutes(now.getDay());
      const minutes = now.getHours() * 60 + now.getMinutes();
      if (minutes < opening) {
        return this.refuse("closed_now", "orderTime");
      }
      return { ok: true, hhmm: "", label: lang === "ar" ? "في أقرب وقت" : "as soon as possible" };
    }
    const parsed = parseTime(typed);
    if (!parsed.ok) {
      return this.refuse("bad_time", "orderTime");
    }
    const opening = this.openingMinutes(now.getDay());
    if (parsed.minutes < opening || parsed.minutes > OPEN_UNTIL) {
      return this.refuse("outside_hours", "orderTime");
    }
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    if (parsed.minutes < nowMinutes) {
      return this.refuse("time_passed", "orderTime");
    }
    return {
      ok: true,
      hhmm: parsed.hhmm,
      label: lang === "ar" ? `النهاردة ${formatCount(parsed.hhmm, "ar")}` : `today at ${parsed.hhmm}`,
    };
  }

  /** When the shop opens on a given weekday, in minutes from midnight. */
  openingMinutes(weekday) {
    return weekday === 5 ? FRIDAY_OPEN_FROM : OPEN_FROM;
  }

  /**
   * Place the demo order for the whole cart, after the same checks the dialog ran.
   *
   * @param {object} args The confirmed arguments.
   * @returns {object} The order receipt, or {ok: false, reason, field}.
   */
  placeOrder(args = {}) {
    const check = this.checkOrder(args);
    if (!check.ok) {
      return check;
    }
    this.orderCount += 1;
    const lang = this.lang;
    const order = {
      orderNumber: `KS-${String(2400 + this.orderCount)}`,
      items: check.items,
      name: check.name,
      fulfillment: check.fulfillment,
      destination: check.destination,
      when: check.when,
      subtotal: check.subtotal,
      subtotalLabel: check.subtotalLabel,
      deliveryFee: check.deliveryFee,
      deliveryFeeLabel: check.deliveryFeeLabel,
      total: check.total,
      totalLabel: check.totalLabel,
      placedAt: new Date().toISOString(),
      paid: false,
    };
    this.lastOrder = order;
    this.cart = new Map();
    this.version += 1;
    this.persist();
    this.renderCart();
    this.renderReceipt();
    this.clearForm();
    return { ok: true, order, cart: this.cartState() };
  }

  /** The cart's public shape. */
  cartState() {
    return {
      version: this.version,
      lines: this.cartLines(),
      itemCount: this.cartLines().reduce((sum, line) => sum + line.quantity, 0),
      subtotal: this.subtotal(),
      subtotalLabel: formatMoney(this.subtotal(), this.lang),
    };
  }

  /** A refusal in the page's language. */
  refuse(code, field) {
    const messages = {
      unknown_item: { ar: "الطبق ده مش في القائمة.", en: "That dish is not on the menu." },
      bad_quantity: { ar: "الكمية لازم تكون بين ١ و ٩٩.", en: "The quantity must be between 1 and 99." },
      too_many: { ar: "أقصى كمية للطبق الواحد ٩٩.", en: "The most you can take of one dish is 99." },
      no_items: { ar: "مفيش أي تغيير مطلوب.", en: "No changes were asked for." },
      empty_cart: { ar: "السلة فاضية، ضيف حاجة الأول.", en: "The cart is empty. Add something first." },
      stale_cart: {
        ar: "السلة اتغيرت بعد ما شفتها. اقرا السلة تاني قبل ما تأكد الأوردر.",
        en: "The cart changed after you looked at it. Read the cart again before confirming.",
      },
      bad_name: { ar: "اكتب اسم بين ٢ و ٨٠ حرف.", en: "Give a name between 2 and 80 characters." },
      bad_phone: {
        ar: "رقم الموبايل لازم يكون ١١ رقم ويبدأ بـ ٠١٠ أو ٠١١ أو ٠١٢ أو ٠١٥.",
        en: "The mobile number must be 11 digits starting 010, 011, 012 or 015.",
      },
      bad_fulfillment: { ar: "اختار استلام ولا توصيل.", en: "Choose pickup or delivery." },
      bad_address: { ar: "عنوان التوصيل ناقص.", en: "The delivery address is missing." },
      below_minimum: {
        ar: `أقل أوردر للتوصيل ${formatMoney(DELIVERY_MINIMUM, this.lang)}. زوّد حاجة أو اختار استلام.`,
        en: `Delivery needs at least ${formatMoney(DELIVERY_MINIMUM, "en")}. Add something or choose pickup.`,
      },
      bad_time: {
        ar: "الوقت مش مفهوم. اكتبه زي ١٩:٣٠ أو ٧:٣٠ م.",
        en: "That time is not clear. Write it like 19:30 or 7:30 pm.",
      },
      outside_hours: {
        ar: "الوقت ده بره مواعيد العمل النهاردة.",
        en: "That time is outside today's opening hours.",
      },
      time_passed: { ar: "الوقت ده عدّى خلاص.", en: "That time has already passed." },
      closed_now: {
        ar: "إحنا لسه مقفولين دلوقتي. شوف المواعيد في قسم «عننا».",
        en: "We are closed right now. See the hours in the About section.",
      },
    };
    const message = messages[code] || { ar: "حصلت مشكلة.", en: "Something went wrong." };
    return { ok: false, reason: message[this.lang], field };
  }

  /** How the page names a delivery destination. */
  destinationLabel(address) {
    return this.lang === "ar" ? `توصيل إلى ${address}` : `Delivery to ${address}`;
  }

  /** How the page names a pickup. */
  pickupLabel() {
    return this.lang === "ar" ? "استلام من الفرع" : "Pickup at the shop";
  }

  // ------------------------------------------------------------------- view

  /** Attach the page's own handlers once. */
  mount() {
    this.form = document.querySelector("#order-form");
    this.errorBox = document.querySelector("#form-error");
    this.form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.submitForm();
    });
    const fulfillment = document.querySelector("#f-fulfillment");
    fulfillment.addEventListener("change", () => this.syncAddressField());
    document.querySelector("#menu-grid").addEventListener("click", (event) => {
      const button = event.target.closest("[data-add]");
      if (button) {
        this.addItem(button.dataset.add, 1);
      }
    });
    document.querySelector("#cart-lines").addEventListener("click", (event) => {
      const button = event.target.closest("[data-step]");
      if (!button) {
        return;
      }
      const id = button.dataset.id;
      const step = Number(button.dataset.step);
      const next = (this.cart.get(id) || 0) + step;
      this.setQuantities([{ id, quantity: Math.max(0, next) }]);
    });
  }

  /** Render everything that depends on the language or the data. */
  render() {
    this.renderMenu();
    this.renderFacts();
    this.renderCart();
    this.renderReceipt();
  }

  /** The menu cards. */
  renderMenu() {
    const lang = this.lang;
    const grid = document.querySelector("#menu-grid");
    grid.textContent = "";
    for (const dish of MENU) {
      const card = document.createElement("article");
      card.className = "dish";
      const head = document.createElement("div");
      head.className = "dish-head";
      const name = document.createElement("h3");
      name.className = "dish-name";
      name.textContent = this.text(dish.name);
      const price = document.createElement("span");
      price.className = "dish-price";
      price.textContent = formatMoney(dish.price, lang);
      head.append(name, price);
      const desc = document.createElement("p");
      desc.className = "dish-desc";
      desc.textContent = this.text(dish.desc);
      const tags = document.createElement("div");
      tags.className = "tags";
      for (const tag of dish.tags[lang]) {
        const chip = document.createElement("span");
        chip.className = "tag";
        chip.textContent = tag;
        tags.append(chip);
      }
      for (const allergen of dish.allergens[lang]) {
        const chip = document.createElement("span");
        chip.className = "tag allergen";
        chip.textContent = `${lang === "ar" ? "بيحتوي" : "contains"} ${allergen}`;
        tags.append(chip);
      }
      const actions = document.createElement("div");
      actions.className = "dish-actions";
      const add = document.createElement("button");
      add.type = "button";
      add.className = "btn-add";
      add.dataset.add = dish.id;
      add.textContent = lang === "ar" ? "ضيف للسلة" : "Add";
      actions.append(add);
      card.append(head, desc, tags, actions);
      grid.append(card);
    }
  }

  /** The facts cards, including what the shop cannot do. */
  renderFacts() {
    const lang = this.lang;
    const facts = document.querySelector("#facts");
    facts.textContent = "";
    const cards = [
      { title: lang === "ar" ? "العنوان" : "Address", body: this.text(FACTS.address) },
      { title: lang === "ar" ? "التليفون" : "Phone", body: this.text(FACTS.phone) },
      { title: lang === "ar" ? "المواعيد" : "Hours", body: this.text(FACTS.hours) },
      { title: lang === "ar" ? "التوصيل" : "Delivery", body: this.text(FACTS.delivery) },
      { title: lang === "ar" ? "الدفع" : "Payment", body: this.text(FACTS.payment) },
    ];
    for (const card of cards) {
      const box = document.createElement("div");
      box.className = "fact";
      const title = document.createElement("h3");
      title.textContent = card.title;
      const body = document.createElement("p");
      body.textContent = card.body;
      box.append(title, body);
      facts.append(box);
    }
    const cannot = document.createElement("div");
    cannot.className = "fact";
    const title = document.createElement("h3");
    title.textContent = lang === "ar" ? "إيه اللي مش بنعمله" : "What we do not do";
    const list = document.createElement("ul");
    for (const line of FACTS.cannot[lang]) {
      const item = document.createElement("li");
      item.textContent = line;
      list.append(item);
    }
    cannot.append(title, list);
    facts.append(cannot);
  }

  /** The cart lines and totals. */
  renderCart() {
    const lang = this.lang;
    const lines = this.cartLines();
    const list = document.querySelector("#cart-lines");
    list.textContent = "";
    document.querySelector("#cart-empty").hidden = lines.length > 0;
    document.querySelector("#totals").hidden = lines.length === 0;
    for (const line of lines) {
      const item = document.createElement("li");
      item.className = "cart-line";
      const name = document.createElement("span");
      name.className = "cart-line-name";
      name.textContent = line.name;
      const qty = document.createElement("span");
      qty.className = "qty";
      const minus = document.createElement("button");
      minus.type = "button";
      minus.dataset.step = "-1";
      minus.dataset.id = line.id;
      minus.setAttribute("aria-label", lang === "ar" ? "قلل واحد" : "One fewer");
      minus.textContent = "−";
      const count = document.createElement("span");
      count.textContent = formatCount(line.quantity, lang);
      const plus = document.createElement("button");
      plus.type = "button";
      plus.dataset.step = "1";
      plus.dataset.id = line.id;
      plus.setAttribute("aria-label", lang === "ar" ? "زوّد واحد" : "One more");
      plus.textContent = "+";
      qty.append(minus, count, plus);
      const total = document.createElement("span");
      total.className = "line-total";
      total.textContent = line.lineTotalLabel;
      item.append(name, qty, total);
      list.append(item);
    }
    const subtotal = this.subtotal();
    const fulfillment = document.querySelector("#f-fulfillment");
    const fee = fulfillment && fulfillment.value === "delivery" && subtotal > 0 ? DELIVERY_FEE : 0;
    document.querySelector("#total-sub").textContent = formatMoney(subtotal, lang);
    document.querySelector("#total-delivery").textContent = fee
      ? formatMoney(fee, lang)
      : lang === "ar"
        ? "—"
        : "—";
    document.querySelector("#total-grand").textContent = formatMoney(subtotal + fee, lang);
  }

  /** The last order, where the page's own button would show it. */
  renderReceipt() {
    const box = document.querySelector("#receipt");
    if (!this.lastOrder) {
      box.hidden = true;
      box.textContent = "";
      return;
    }
    const lang = this.lang;
    const order = this.lastOrder;
    box.textContent = "";
    const title = document.createElement("h3");
    title.textContent = `${lang === "ar" ? "أوردر رقم" : "Order"} ${order.orderNumber}`;
    const summary = document.createElement("p");
    summary.textContent =
      lang === "ar"
        ? `شكراً يا ${order.name}. ${order.destination}، ${order.when}. الإجمالي ${order.totalLabel}. الدفع كاش عند الاستلام.`
        : `Thank you, ${order.name}. ${order.destination}, ${order.when}. Total ${order.totalLabel}. Pay cash on collection.`;
    const list = document.createElement("ul");
    for (const line of order.items) {
      const item = document.createElement("li");
      item.textContent = `${formatCount(line.quantity, lang)} × ${line.name} — ${line.lineTotalLabel}`;
      list.append(item);
    }
    const note = document.createElement("p");
    note.className = "muted";
    note.textContent =
      lang === "ar" ? "ده أوردر تجريبي: مفيش دفع ولا توصيل حقيقي." : "This is a demo order: nothing is paid or delivered.";
    box.append(title, summary, list, note);
    box.hidden = false;
  }

  /** Show the address field only for delivery. */
  syncAddressField() {
    const delivery = document.querySelector("#f-fulfillment").value === "delivery";
    document.querySelector("#l-address").hidden = !delivery;
    document.querySelector("#f-address").hidden = !delivery;
    this.renderCart();
  }

  /** The page's own form submit: the same check and the same order the assistant uses. */
  submitForm() {
    const data = new FormData(this.form);
    const result = this.placeOrder({
      name: data.get("name"),
      phone: data.get("phone"),
      fulfillment: data.get("fulfillment"),
      address: data.get("address"),
      orderTime: data.get("time"),
      expectedVersion: this.version,
    });
    if (!result.ok) {
      this.errorBox.textContent = result.reason;
      this.errorBox.hidden = false;
      const field = result.field && this.form.querySelector(`[name="${result.field}"]`);
      if (field) {
        field.focus();
      }
      return;
    }
    this.errorBox.hidden = true;
    this.errorBox.textContent = "";
    document.querySelector("#receipt").scrollIntoView({ block: "nearest" });
  }

  /** Empty the form after an order. Called by the operation, so no focus moves. */
  clearForm() {
    for (const name of ["name", "phone", "address", "time"]) {
      const input = this.form.querySelector(`[name="${name}"]`);
      if (input) {
        input.value = "";
      }
    }
    this.errorBox.hidden = true;
    this.errorBox.textContent = "";
    this.syncAddressField();
  }

  /** Switch the page between Arabic and English. */
  setLang(lang) {
    const next = lang === "en" ? "en" : "ar";
    document.documentElement.lang = next;
    document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    document.querySelector("#lang-toggle").setAttribute(
      "aria-label",
      next === "ar" ? "Switch to English" : "التبديل للعربية",
    );
    this.render();
  }
}

/** A date as YYYY-MM-DD in local time. */
function isoDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Exported for the tests: the number formatting the page uses for its own labels. */
export { formatMoney, formatCount, toArabicDigits, parseTime };
