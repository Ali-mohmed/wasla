/**
 * An Arabic heading for the runtime's English consent card.
 *
 * The runtime draws the card that asks permission to contact another agent site
 * (runtime/ui.js). Its words are English, and the runtime is a dependency this site copies
 * unchanged, so the site cannot translate it. What it can do is say the same thing in
 * Arabic above the card, and leave the English text exactly where it is. Nothing is
 * hidden, nothing is reworded, and the buttons stay the runtime's own.
 *
 * This is the honest shape of a localization layer for a runtime that has no message
 * catalogue yet. The README says so, and the write-up lists it as the gap the spec should
 * close next.
 */

const HEADING = "طلب من موقع تاني";
const BODY =
  "المساعد هيبعت طلب للموقع اللي تحت، بعد موافقتك. الموافقة على اليمين: «Allow» مرة واحدة، «Always allow» دايمًا للموقع ده، و«Decline» رفض.";

/**
 * Add the Arabic heading to every consent card in the panel, now and as they appear.
 *
 * @param {Element} root The assistant panel (#agent-app).
 * @returns {() => void} A function that stops watching.
 */
export function localizeConsentCards(root) {
  if (!root) {
    return () => {};
  }
  const seen = new WeakSet();

  /** Add the heading to one card, once. */
  const label = (card) => {
    if (!card || seen.has(card) || card.querySelector(".ns-consent-ar")) {
      return;
    }
    seen.add(card);
    const heading = document.createElement("div");
    heading.className = "ns-consent-ar";
    heading.lang = "ar";
    heading.dir = "rtl";
    // The runtime's own title names the partner, such as "Contact Nile Sweets on your
    // behalf?"; use that name. The line under it mixes the host with a token estimate,
    // so take only the host from it.
    const englishTitle = (card.querySelector(".ns-consent-title")?.textContent || "").trim();
    const named = /Contact\s+(.+?)\s+on your behalf/i.exec(englishTitle);
    const host = (card.querySelector(".ns-consent-sub")?.textContent || "").split("·")[0].trim();
    const subject = named ? named[1] : host;
    heading.textContent = subject ? `${HEADING}: ${subject}` : HEADING;
    const body = document.createElement("div");
    body.className = "ns-consent-ar";
    body.lang = "ar";
    body.dir = "rtl";
    body.style.fontWeight = "400";
    body.textContent = BODY;
    const title = card.querySelector(".ns-consent-title");
    if (title && title.parentElement === card) {
      title.insertAdjacentElement("beforebegin", heading);
    } else {
      card.prepend(heading);
    }
    const actions = card.querySelector(".ns-consent-actions");
    if (actions) {
      actions.insertAdjacentElement("beforebegin", body);
    } else {
      card.append(body);
    }
    // The card is a group of controls; name it in Arabic for a screen reader, and keep
    // the English title in the description.
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", englishTitle ? `${HEADING}: ${englishTitle}` : HEADING);
  };

  /** Scan the panel for cards. */
  const scan = () => {
    for (const card of root.querySelectorAll(".ns-consent")) {
      label(card);
    }
  };

  scan();
  const observer = new MutationObserver(scan);
  observer.observe(root, { childList: true, subtree: true });
  return () => observer.disconnect();
}
