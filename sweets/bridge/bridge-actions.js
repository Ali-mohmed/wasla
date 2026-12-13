// The actions حلواني النيل shares with other agent sites, through its action bridge.
//
// A partner's assistant calls get_shop_state from its own page. The runtime runs it here,
// in a hidden frame on this site's origin, with this site's own code and no page. That is
// why this module imports the data and not the page script: the frame has no page to read.
//
// It returns only what the public page already shows: the sweets, their prices, what has
// run out, the address, phone and hours. Nothing about any visitor.
import { FACTS, SWEETS } from "../data.mjs";

/** The sites allowed to call this read: the koshary shop next door, local and deployed. */
const CALLERS = [
  "https://wasla-koshary.vercel.app",
  "http://127.0.0.1:8083",
  "http://localhost:8083",
];

class BridgeActions {
  /**
   * Register the shared read.
   *
   * @param {object} actions The runtime registry facade.
   */
  static registerActions(actions) {
    actions.register({
      name: "get_shop_state",
      description:
        "Read what the sweets shop has available today, with prices per kilo, ingredients, allergens and what has run out, plus its address, phone, opening hours and how to order. Changes nothing. Call it before answering about anything this shop sells or how to reach it.",
      effect: "read",
      availability: "bridge",
      callerOrigins: CALLERS,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: BridgeActions.readState,
    });
  }

  /**
   * The shop's public data, in both languages, with numbers the caller can format itself.
   *
   * @returns {object} Tonight's sweets and the shop's facts.
   */
  static readState() {
    return {
      shop: { ar: "حلواني النيل", en: "Nile Sweets" },
      tonight: SWEETS.map((sweet) => ({
        id: sweet.id,
        name: sweet.name.ar,
        nameEn: sweet.name.en,
        pricePerKilo: sweet.price,
        currency: "EGP",
        description: sweet.desc.ar,
        descriptionEn: sweet.desc.en,
        allergens: sweet.allergens.ar,
        allergensEn: sweet.allergens.en,
        availableTonight: sweet.availableTonight,
      })),
      facts: {
        address: FACTS.address.ar,
        addressEn: FACTS.address.en,
        phone: FACTS.phone.ar,
        hours: FACTS.hours.ar,
        hoursEn: FACTS.hours.en,
        ordering: FACTS.ordering.ar,
        orderingEn: FACTS.ordering.en,
        cannot: FACTS.cannot.ar,
        cannotEn: FACTS.cannot.en,
      },
    };
  }
}

export const registerActions = BridgeActions.registerActions;
