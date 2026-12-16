import { configurable } from "../util.callback.js";
import {
  callMethod,
  ELEMENT_NODE,
  getComputedStyleOf,
  getOwnerDocument,
  getTagName,
  getVirtualShadowRoot,
  readProperty,
  TEXT_NODE
} from "../util.dom.js";
const HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
const INLINE_DISPLAY_PATTERN = /^(inline|contents)$/;
const WHITESPACE_PATTERN = /^[ \t\n\f\r]+$/;
const SPACE = " ";
const EMPTY = 0;
const WHITESPACE = 1;
const CONTENT = 2;
const DEFAULT_SETTINGS = Object.freeze({
  preservedTagNames: Object.freeze([
    // Void
    "AREA",
    "BASE",
    "BR",
    "COL",
    "EMBED",
    "HR",
    "IMG",
    "INPUT",
    "LINK",
    "META",
    "PARAM",
    "SOURCE",
    "TRACK",
    "WBR",
    // Structure
    "BODY",
    "COLGROUP",
    "HEAD",
    "HTML",
    "TD",
    "TH",
    "TR",
    // Content of their own, or a placeholder
    "AUDIO",
    "CANVAS",
    "FRAME",
    "IFRAME",
    "OBJECT",
    "OPTION",
    "SLOT",
    "TEMPLATE",
    "TEXTAREA",
    "VIDEO"
  ])
});
function removeEmptyTexts(parent) {
  if (!parent) return;
  for (const child of [...readProperty(parent, "childNodes")]) {
    if (readProperty(child, "nodeType") === TEXT_NODE && !child.nodeValue) {
      callMethod(child, "remove");
    }
  }
}
function getContent(element, preservedTagNames) {
  if (readProperty(element, "namespaceURI") !== HTML_NAMESPACE) return CONTENT;
  if (preservedTagNames.includes(getTagName(element).toUpperCase())) return CONTENT;
  if (callMethod(element, "hasAttributes")) return CONTENT;
  if (getVirtualShadowRoot(element)) return CONTENT;
  let content = EMPTY;
  for (const child of readProperty(element, "childNodes")) {
    const nodeType = readProperty(child, "nodeType");
    if (nodeType === TEXT_NODE) {
      if (!child.nodeValue) continue;
      if (!WHITESPACE_PATTERN.test(child.nodeValue)) return CONTENT;
      content = WHITESPACE;
      continue;
    }
    if (nodeType !== ELEMENT_NODE) return CONTENT;
    content = Math.max(content, getContent(child, preservedTagNames));
    if (content === CONTENT) return CONTENT;
  }
  return content;
}
function create(settings) {
  const preservedTagNames = (settings.preservedTagNames ?? DEFAULT_SETTINGS.preservedTagNames).map((tagName) => tagName.toUpperCase());
  return (liveElement, virtualElement) => {
    removeEmptyTexts(virtualElement);
    removeEmptyTexts(getVirtualShadowRoot(virtualElement));
    const content = getContent(virtualElement, preservedTagNames);
    if (content === CONTENT) return;
    if (content === EMPTY) return null;
    const display = getComputedStyleOf(liveElement)?.display;
    if (display === void 0) return;
    return INLINE_DISPLAY_PATTERN.test(display) ? callMethod(getOwnerDocument(virtualElement), "createTextNode", SPACE) : null;
  };
}
var emptyNode_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  emptyNode_default as default
};
