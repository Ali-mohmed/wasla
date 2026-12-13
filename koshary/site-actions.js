// Registers the koshary shop's operations with the runtime. agent-manifest.json loads
// this module through "actions.module", and only the names in "actions.agentTools" become
// model tools, called website_<name>.
//
// Every action wraps a method on App.page, so the assistant and the page's own buttons
// follow one set of rules. The descriptions are written twice: the Arabic network gets
// Arabic tool descriptions, the English network gets English ones, and the page's
// language decides which the visitor's model reads.
import { App } from "./script.js";

/** The language of the page, which is the language of the network the visitor is running. */
const lang = () => App.page.lang;
const ar = () => lang() === "ar";

/** One sentence per action, in both languages. */
const SAY = {
  read: {
    ar: "اقرأ القائمة بالأسعار والمكونات ومسببات الحساسية، والسلة ورقم إصدارها، وآخر أوردر تجريبي في التبويب ده، وتاريخ ووقت النهاردة، وبيانات المحل من الصفحة: العنوان والتليفون والمواعيد والتوصيل والدفع، وإيه اللي المحل مش بيعمله، ولينك محل الحلويات اللي جنبنا. ناديها قبل أي إجابة عن أي حاجة من دول، وناديها تاني في كل دور محتاجها، لأن الزائر ممكن يكون بيستخدم الصفحة بنفسه.",
    en: "Read the menu with prices, ingredients and allergens; the cart and its version; the latest demo order in this tab; today's date and time; and the page's facts with links: address, phone, hours, delivery, payment, what the shop does not do, and the neighbouring sweets shop. Call it before answering about any of these, and again in each turn that needs it, because the visitor can use the page at the same time.",
  },
  add: {
    ar: "ناديها بس لما الزائر يطلب حاجة، وبمعرّف من website_get_shop_state. تضيف كمية من طبق واحد للسلة الظاهرة، وتسيب الباقي زي ما هو. بترجع السلة برقم الإصدار الجديد، أو ok false مع السبب. مش بتعمل أوردر.",
    en: "Call it only when the visitor asks, with an id from website_get_shop_state. It adds a quantity of one dish to the visible cart and keeps the rest. It returns the cart with its new version, or ok false with a reason. It does not place an order.",
  },
  setQuantities: {
    ar: "ناديها بس لما الزائر يطلب تعديل أو حذف. بتحدد الكمية النهائية لكل طبق مذكور؛ ٠ بيحذفه، والأطباق اللي مش مذكورة بتفضل زي ما هي. بتفحص كل السطور قبل ما تغير أي حاجة. بترجع السلة برقم الإصدار الجديد، أو ok false مع السبب.",
    en: "Call it only when the visitor asks to change or remove dishes. It sets the exact quantity of each listed dish; 0 removes it, and dishes not listed stay as they are. It checks every line before changing any. It returns the cart with its new version, or ok false with a reason.",
  },
  order: {
    ar: "تعمل أوردر تجريبي لكل السلة الحالية. اسأل الأول عن الاسم والموبايل، واستلام ولا توصيل، والعنوان لو توصيل، والوقت لو الزائر عايز وقت. المحل بيفحص المواعيد بنفسه، فلو رفض الوقت قول السبب للزائر. في نفس الدور اللي هتناديها فيه، نادي website_get_shop_state الأول واستنى نتيجتها: محتاجة رقم إصدار السلة الحالي، ونتايج الأدوار اللي فاتت مش محفوظة. المتصفح بيسأل الزائر يأكد قبل التنفيذ. المحل بيرفض expectedVersion قديم. بترجع الأوردر برقمه. مفيش دفع.",
    en: "Place the demo order for the whole current cart. First ask for the visitor's name and mobile number, pickup or delivery, the address if it is delivery, and a time only if they want one. The shop checks opening hours itself, so if it refuses the time, tell the visitor why. In the same turn you call it, first call website_get_shop_state and wait for its result: it needs the current cart version, and results from earlier turns are not kept. The browser asks the visitor to confirm before it runs. The shop refuses a stale expectedVersion. It returns the order with its number. No payment is taken.",
  },
  id: { ar: "معرّف الطبق من website_get_shop_state.", en: "Dish id from website_get_shop_state." },
  quantity: { ar: "كام واحد تضيف.", en: "How many to add." },
  quantitySet: { ar: "الكمية الجديدة؛ ٠ بيحذف الطبق.", en: "The new quantity; 0 removes the dish." },
  items: { ar: "سطر لكل طبق هيتغير.", en: "One line per dish to change." },
  name: { ar: "الاسم اللي الزائر قاله.", en: "The name the visitor gave." },
  phone: {
    ar: "رقم موبايل مصري اللي الزائر قاله: ١١ رقم بيبدأ ٠١٠ أو ٠١١ أو ٠١٢ أو ٠١٥.",
    en: "The Egyptian mobile number the visitor gave: 11 digits starting 010, 011, 012 or 015.",
  },
  fulfillment: { ar: "استلام ولا توصيل، زي ما الزائر اختار.", en: "Pickup or delivery, as the visitor chose." },
  address: { ar: "عنوان التوصيل اللي الزائر قاله. للتوصيل بس.", en: "The delivery address the visitor gave. Only for delivery." },
  orderTime: {
    ar: "وقت النهاردة بصيغة HH:MM على مدار ٢٤ ساعة، زي 18:30. سيبه فاضي لو الزائر عايز في أقرب وقت.",
    en: "A time today as HH:MM on a 24-hour clock, such as 18:30. Leave it out for as soon as possible.",
  },
  expectedVersion: {
    ar: "آخر رقم إصدار للسلة في الدور ده: من website_get_shop_state، أو من تغيير في السلة بعد القراءة.",
    en: "The latest cart version in this turn: from website_get_shop_state, or from a cart change made after that read.",
  },
};

/** Registers the shop's actions. The runtime calls this export. */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * @param {object} actions The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.addToCartAction());
    actions.register(SiteActions.setCartQuantitiesAction());
    actions.register(SiteActions.placeDemoOrderAction());
  }

  /** The read action that returns the page's data and current state. */
  static readStateAction() {
    return {
      name: "get_shop_state",
      description: SAY.read[lang()],
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  /** The write that adds dishes to the cart. */
  static addToCartAction() {
    return {
      name: "add_to_cart",
      description: SAY.add[lang()],
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id", "quantity"],
        properties: {
          id: {
            type: "string",
            enum: App.page.catalogIds(),
            description: SAY.id[lang()],
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 99,
            description: SAY.quantity[lang()],
          },
        },
      },
      execute: (args) => App.page.addItem(args.id, args.quantity),
    };
  }

  /** The write that sets exact quantities, which also removes dishes. */
  static setCartQuantitiesAction() {
    return {
      name: "set_cart_quantities",
      description: SAY.setQuantities[lang()],
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["items"],
        properties: {
          items: {
            type: "array",
            minItems: 1,
            maxItems: 20,
            description: SAY.items[lang()],
            items: {
              type: "object",
              additionalProperties: false,
              required: ["id", "quantity"],
              properties: {
                id: {
                  type: "string",
                  enum: App.page.catalogIds(),
                  description: SAY.id[lang()],
                },
                quantity: {
                  type: "integer",
                  minimum: 0,
                  maximum: 99,
                  description: SAY.quantitySet[lang()],
                },
              },
            },
          },
        },
      },
      execute: (args) => App.page.setQuantities(args.items),
    };
  }

  /** The irreversible demo order the visitor must confirm. */
  static placeDemoOrderAction() {
    return {
      name: "place_demo_order",
      description: SAY.order[lang()],
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["name", "phone", "fulfillment", "expectedVersion"],
        properties: {
          name: { type: "string", maxLength: 80, description: SAY.name[lang()] },
          phone: { type: "string", maxLength: 20, description: SAY.phone[lang()] },
          fulfillment: {
            type: "string",
            enum: ["pickup", "delivery"],
            description: SAY.fulfillment[lang()],
          },
          address: { type: "string", maxLength: 300, description: SAY.address[lang()] },
          orderTime: { type: "string", maxLength: 20, description: SAY.orderTime[lang()] },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: SAY.expectedVersion[lang()],
          },
        },
      },
      execute: (args) => App.page.placeOrder(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
export { ar };
