// The English publication loads the same actions module as the Arabic one, by a path of
// its own. It resolves to the same module instance as the page's import, so the visitor
// has one cart, not two.
export { registerActions } from "../site-actions.js";
