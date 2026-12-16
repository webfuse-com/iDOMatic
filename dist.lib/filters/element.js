import { configurable } from "../util.callback.js";
import { callMethod, getTagName } from "../util.dom.js";
const SCRIPT_TAG_NAME = "SCRIPT";
const LINK_TAG_NAME = "LINK";
const TYPE_ATTRIBUTE_NAME = "type";
const REL_ATTRIBUTE_NAME = "rel";
const TOKEN_SEPARATOR_PATTERN = /[ \t\n\f\r]+/;
const DEFAULT_SETTINGS = Object.freeze({
  tagNames: Object.freeze(["NOSCRIPT", "SCRIPT", "STYLE", "TEMPLATE"]),
  selectors: Object.freeze([]),
  preservedScriptTypes: Object.freeze(["application/ld+json"]),
  resourceLinkRelations: Object.freeze([
    "apple-touch-icon",
    "dns-prefetch",
    "icon",
    "manifest",
    "mask-icon",
    "modulepreload",
    "preconnect",
    "prefetch",
    "preload",
    "shortcut",
    "stylesheet"
  ])
});
function getAttributeTokens(element, attributeName) {
  return (callMethod(element, "getAttribute", attributeName) ?? "").toLowerCase().split(TOKEN_SEPARATOR_PATTERN).filter(Boolean);
}
function create(settings) {
  const tagNames = (settings.tagNames ?? DEFAULT_SETTINGS.tagNames).map((tagName) => tagName.toUpperCase());
  const preservedScriptTypes = (settings.preservedScriptTypes ?? DEFAULT_SETTINGS.preservedScriptTypes).map((type) => type.toLowerCase());
  const resourceLinkRelations = (settings.resourceLinkRelations ?? DEFAULT_SETTINGS.resourceLinkRelations).map((relation) => relation.toLowerCase());
  const selector = (settings.selectors ?? DEFAULT_SETTINGS.selectors).join(", ");
  return (_liveElement, virtualElement) => {
    if (selector && callMethod(virtualElement, "matches", selector)) return null;
    const tagName = getTagName(virtualElement).toUpperCase();
    if (tagName === LINK_TAG_NAME) {
      const relations = getAttributeTokens(virtualElement, REL_ATTRIBUTE_NAME);
      if (relations.length && relations.every((relation) => resourceLinkRelations.includes(relation))) return null;
      return;
    }
    if (!tagNames.includes(tagName)) return;
    if (tagName === SCRIPT_TAG_NAME && preservedScriptTypes.includes(getAttributeTokens(virtualElement, TYPE_ATTRIBUTE_NAME).join(" "))) return;
    return null;
  };
}
var element_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  element_default as default
};
