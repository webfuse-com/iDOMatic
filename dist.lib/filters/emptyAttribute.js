import { configurable } from "../util.callback.js";
import { callMethod, readProperty } from "../util.dom.js";
const EMPTY_VALUE_PATTERN = /^[ \t\n\f\r]*$/;
const DATA_ATTRIBUTE_PREFIX = "data-";
const DEFAULT_SETTINGS = Object.freeze({
  preservedAttributeNames: Object.freeze([
    // Boolean: by presence
    "allowfullscreen",
    "async",
    "autofocus",
    "autoplay",
    "checked",
    "controls",
    "default",
    "defer",
    "disabled",
    "formnovalidate",
    "hidden",
    "inert",
    "ismap",
    "itemscope",
    "loop",
    "multiple",
    "muted",
    "nomodule",
    "novalidate",
    "open",
    "playsinline",
    "readonly",
    "required",
    "reversed",
    "selected",
    "shadowrootclonable",
    "shadowrootdelegatesfocus",
    "shadowrootserializable",
    // Enumerated: the empty value a state of its own (e.g., 'contenteditable=""' as editable)
    "contenteditable",
    "popover",
    "spellcheck",
    "translate",
    // The empty value itself (e.g., 'alt=""' as decorative, 'href=""' as a link, 'lang=""' as unknown)
    "alt",
    "download",
    "href",
    "lang",
    "srcdoc",
    "value"
  ]),
  dataAttributes: true
});
function create(settings) {
  const preservedAttributeNames = (settings.preservedAttributeNames ?? DEFAULT_SETTINGS.preservedAttributeNames).map((name) => name.toLowerCase());
  const dataAttributes = settings.dataAttributes ?? DEFAULT_SETTINGS.dataAttributes;
  return (_liveElement, virtualElement) => {
    const emptyAttributeNames = [...readProperty(virtualElement, "attributes")].filter((attribute) => EMPTY_VALUE_PATTERN.test(attribute.value)).map((attribute) => attribute.name).filter((name) => {
      const lowerCaseName = name.toLowerCase();
      return !preservedAttributeNames.includes(lowerCaseName) && !(dataAttributes && lowerCaseName.startsWith(DATA_ATTRIBUTE_PREFIX));
    });
    for (const name of emptyAttributeNames) {
      callMethod(virtualElement, "removeAttribute", name);
    }
  };
}
var emptyAttribute_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  emptyAttribute_default as default
};
