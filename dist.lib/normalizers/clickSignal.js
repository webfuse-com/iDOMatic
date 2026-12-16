import { callMethod, getComputedStyleOf, getEventTypes, readProperty } from "../util.dom.js";
import { configurable, hasTagName } from "./util.js";
const POINTER_CURSOR = "pointer";
const ROLE_ATTRIBUTE_NAME = "role";
const HANDLER_PREFIX = "on";
const ROOT_TAG_NAMES = ["HTML", "BODY"];
const INTERACTIVE_SELECTOR = [
  "a[href]",
  "area[href]",
  "audio[controls]",
  "button",
  "embed",
  "iframe",
  "input",
  "label",
  "object",
  "option",
  "select",
  "summary",
  "textarea",
  "video[controls]",
  '[contenteditable]:not([contenteditable="false"])',
  // Interactive roles only: not structural ones (e.g., 'list'), keeping nothing within from being clickable
  ...[
    "button",
    "checkbox",
    "combobox",
    "link",
    "listbox",
    "menuitem",
    "menuitemcheckbox",
    "menuitemradio",
    "option",
    "radio",
    "searchbox",
    "slider",
    "spinbutton",
    "switch",
    "tab",
    "textbox"
  ].map((role) => `[role~="${role}"]`)
].join(", ");
const OWN_MEANING_SELECTOR = `${INTERACTIVE_SELECTOR}, [role]`;
const DEFAULT_SETTINGS = Object.freeze({
  role: "button",
  eventTypes: Object.freeze([
    "click",
    "mousedown",
    "mouseup",
    "pointerdown",
    "pointerup"
  ])
});
function getParent(element) {
  const parent = readProperty(element, "parentElement") ?? null;
  if (parent) return parent;
  return callMethod(element, "getRootNode").host ?? null;
}
function hasPointerCursor(element) {
  return getComputedStyleOf(element)?.cursor === POINTER_CURSOR;
}
function hasOwnPointerCursor(element) {
  const parent = getParent(element);
  return hasPointerCursor(element) && !(parent && hasPointerCursor(parent));
}
function hasHandler(element, eventTypes) {
  const recordedTypes = getEventTypes(element);
  return eventTypes.some((type) => {
    const handlerName = `${HANDLER_PREFIX}${type}`;
    return recordedTypes.has(type) || !callMethod(element, "hasAttribute", handlerName) && (readProperty(element, handlerName) ?? null) !== null;
  });
}
function isDelegating(element) {
  if (callMethod(element, "querySelector", INTERACTIVE_SELECTOR)) return true;
  if (hasPointerCursor(element)) return false;
  for (const descendant of callMethod(element, "querySelectorAll", "*")) {
    if (hasPointerCursor(descendant)) return true;
  }
  return false;
}
function isClickable(element, eventTypes) {
  if (hasTagName(element, ROOT_TAG_NAMES)) return false;
  if (callMethod(element, "matches", OWN_MEANING_SELECTOR)) return false;
  return hasOwnPointerCursor(element) || hasHandler(element, eventTypes) && !isDelegating(element);
}
function hasClickableAncestor(element, eventTypes) {
  for (let ancestor = getParent(element); ancestor; ancestor = getParent(ancestor)) {
    if (isClickable(ancestor, eventTypes)) return true;
  }
  return false;
}
function create(settings) {
  const role = settings.role ?? DEFAULT_SETTINGS.role;
  const eventTypes = settings.eventTypes ?? DEFAULT_SETTINGS.eventTypes;
  return (liveElement, virtualElement) => {
    if (!isClickable(liveElement, eventTypes)) return;
    const parent = getParent(liveElement);
    if (parent && callMethod(parent, "closest", INTERACTIVE_SELECTOR)) return;
    if (hasClickableAncestor(liveElement, eventTypes)) return;
    callMethod(virtualElement, "setAttribute", ROLE_ATTRIBUTE_NAME, role);
  };
}
var clickSignal_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  clickSignal_default as default
};
