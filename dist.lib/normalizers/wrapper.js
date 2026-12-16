import { configurable } from "../util.callback.js";
import {
  callMethod,
  ELEMENT_NODE,
  getComputedStyleOf,
  getLiveCounterpart,
  getTagName,
  getVirtualShadowRoot,
  readProperty,
  TEXT_NODE
} from "../util.dom.js";
const HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
const COMMENT_NODE = 8;
const WHITESPACE_PATTERN = /^[ \t\n\f\r]*$/;
const CONTENTS_DISPLAY = "contents";
const INLINE_DISPLAY_PREFIX = "inline";
const BLOCK_DISPLAY_PATTERN = /^(block|flex|flow-root|grid|list-item|table)\b/;
const INLINE = "inline";
const BLOCK = "block";
const DEFAULT_SETTINGS = Object.freeze({
  tagNames: Object.freeze(["DIV", "SPAN"])
});
function getOuterDisplay(display) {
  if (display.startsWith(INLINE_DISPLAY_PREFIX)) return INLINE;
  if (BLOCK_DISPLAY_PATTERN.test(display)) return BLOCK;
  return display;
}
function getOnlyChild(element) {
  let child = null;
  let hasWhitespace = false;
  for (const node of readProperty(element, "childNodes")) {
    const nodeType = readProperty(node, "nodeType");
    if (nodeType === ELEMENT_NODE) {
      if (child) return { child: null, hasWhitespace };
      child = node;
      continue;
    }
    if (nodeType === TEXT_NODE) {
      if (!WHITESPACE_PATTERN.test(node.nodeValue ?? "")) return { child: null, hasWhitespace };
      hasWhitespace ||= !!node.nodeValue;
      continue;
    }
    if (nodeType !== COMMENT_NODE) return { child: null, hasWhitespace };
  }
  return { child, hasWhitespace };
}
function create(settings) {
  const tagNames = (settings.tagNames ?? DEFAULT_SETTINGS.tagNames).map((tagName) => tagName.toUpperCase());
  return (liveElement, virtualElement) => {
    if (readProperty(virtualElement, "namespaceURI") !== HTML_NAMESPACE) return;
    if (!tagNames.includes(getTagName(virtualElement).toUpperCase())) return;
    if (callMethod(virtualElement, "hasAttributes")) return;
    if (getVirtualShadowRoot(virtualElement)) return;
    const { child, hasWhitespace } = getOnlyChild(virtualElement);
    if (!child) return;
    const liveChild = getLiveCounterpart(child) ?? child;
    const display = getComputedStyleOf(liveElement)?.display;
    const childDisplay = getComputedStyleOf(liveChild)?.display;
    if (display === void 0 || childDisplay === void 0) return;
    const isContents = display === CONTENTS_DISPLAY;
    const outerDisplay = getOuterDisplay(display);
    if (!isContents && outerDisplay !== getOuterDisplay(childDisplay)) return;
    if (hasWhitespace && (isContents || outerDisplay === INLINE)) return;
    return child;
  };
}
var wrapper_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  wrapper_default as default
};
