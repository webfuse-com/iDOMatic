import { configurable } from "../util.callback.js";
import { callMethod, getVirtualShadowRoot, readProperty } from "../util.dom.js";
const COMMENT_NODE = 8;
const DEFAULT_SETTINGS = Object.freeze({});
function removeComments(parent) {
  if (!parent) return;
  for (const child of [...readProperty(parent, "childNodes")]) {
    if (readProperty(child, "nodeType") === COMMENT_NODE) {
      callMethod(child, "remove");
    }
  }
}
function create(_settings) {
  return (_liveElement, virtualElement) => {
    removeComments(virtualElement);
    removeComments(getVirtualShadowRoot(virtualElement));
  };
}
var comment_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  comment_default as default
};
