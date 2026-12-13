// حلواني النيل — the shop's own action, registered on its page.
//
// One read, and nothing else: this shop takes orders by phone, so there is nothing to
// write. The same action name is shared with partner sites through the bridge
// (bridge/bridge-actions.js), so a partner's instructions fit both.
import { App } from "./script.js";

/** The language of the page, which is the language of the network the visitor runs. */
const lang = () => App.page.lang;

class SiteActions {
  /**
   * Register the shop's action.
   *
   * @param {object} actions The runtime registry facade.
   */
  static registerActions(actions) {
    actions.register({
      name: "get_shop_state",
      description:
        lang() === "ar"
          ? "اقرا حلويات النهاردة بالأسعار والمكونات ومسببات الحساسية، وإيه اللي خلص، وبيانات المحل: العنوان والتليفون والمواعيد وطريقة الطلب، وإيه اللي المحل مش بيعمله. ناديها قبل أي إجابة عن أي حاجة من دول. مش بتغير حاجة."
          : "Read today's sweets with prices, ingredients and allergens, which ones have run out, and the shop's facts: address, phone, hours, how to order, and what the shop does not do. Call it before answering about any of these. It changes nothing.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    });
  }
}

export const registerActions = SiteActions.registerActions;
