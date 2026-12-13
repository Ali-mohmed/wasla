// حلواني النيل — the page object. The sweets shop has no online order: the page shows
// what is available tonight and the phone number, and the assistant answers from the same
// data. That is the point of this second site: it is a partner that shares one honest read
// with the shop next door.
import { FACTS, SWEETS } from "./data.mjs";
import { formatMoney } from "./kit/ar.mjs";

/** The page. App.page is the one instance the site uses. */
export class App {
  static page = null;

  static start() {
    App.page = new Page();
    App.page.render();
  }
}

class Page {
  /** The language the page is showing. */
  get lang() {
    return document.documentElement.lang === "en" ? "en" : "ar";
  }

  /** This language's text for an {ar, en} pair. */
  text(pair) {
    return pair[this.lang] ?? pair.ar;
  }

  /** The ids of the sweets, for a schema's enum. */
  catalogIds() {
    return SWEETS.map((sweet) => sweet.id);
  }

  /**
   * The page's data as plain JSON. The site's read action returns exactly this, and the
   * page renders from the same objects.
   */
  getState() {
    const lang = this.lang;
    return {
      language: lang,
      shop: this.lang === "ar" ? "حلواني النيل" : "Nile Sweets",
      tonight: SWEETS.map((sweet) => ({
        id: sweet.id,
        name: this.text(sweet.name),
        price: sweet.price,
        priceLabel: formatMoney(sweet.price, lang),
        unit: this.text(sweet.unit),
        description: this.text(sweet.desc),
        allergens: sweet.allergens[lang],
        availableTonight: sweet.availableTonight,
      })),
      facts: {
        address: this.text(FACTS.address),
        phone: this.text(FACTS.phone),
        hours: this.text(FACTS.hours),
        ordering: this.text(FACTS.ordering),
        cannot: FACTS.cannot[lang],
      },
    };
  }

  /** Render the page from the same data the assistant reads. */
  render() {
    const lang = this.lang;
    const grid = document.querySelector("#sweets-grid");
    grid.textContent = "";
    for (const sweet of SWEETS) {
      const card = document.createElement("article");
      card.className = "dish";
      const head = document.createElement("div");
      head.className = "dish-head";
      const name = document.createElement("h3");
      name.className = "dish-name";
      name.textContent = this.text(sweet.name);
      const price = document.createElement("span");
      price.className = "dish-price";
      price.textContent = `${formatMoney(sweet.price, lang)} / ${this.text(sweet.unit)}`;
      head.append(name, price);
      const desc = document.createElement("p");
      desc.className = "dish-desc";
      desc.textContent = this.text(sweet.desc);
      const tags = document.createElement("div");
      tags.className = "tags";
      for (const allergen of sweet.allergens[lang]) {
        const chip = document.createElement("span");
        chip.className = "tag allergen";
        chip.textContent = `${lang === "ar" ? "بيحتوي" : "contains"} ${allergen}`;
        tags.append(chip);
      }
      const tonight = document.createElement("span");
      tonight.className = sweet.availableTonight ? "tag" : "tag allergen";
      tonight.textContent = sweet.availableTonight
        ? lang === "ar"
          ? "متاح النهاردة"
          : "available today"
        : lang === "ar"
          ? "مش متاح النهاردة"
          : "not available today";
      tags.append(tonight);
      card.append(head, desc, tags);
      grid.append(card);
    }

    const facts = document.querySelector("#facts");
    facts.textContent = "";
    const cards = [
      { title: lang === "ar" ? "العنوان" : "Address", body: this.text(FACTS.address) },
      { title: lang === "ar" ? "التليفون" : "Phone", body: this.text(FACTS.phone) },
      { title: lang === "ar" ? "المواعيد" : "Hours", body: this.text(FACTS.hours) },
      { title: lang === "ar" ? "الطلب" : "Ordering", body: this.text(FACTS.ordering) },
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
}
