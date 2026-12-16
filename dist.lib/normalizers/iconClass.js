import { callMethod, readProperty } from "../util.dom.js";
import {
  configurable,
  createImage,
  DEFAULT_LABEL_ATTRIBUTE_NAMES,
  getGeneratedContent,
  getLabel,
  hasTagName,
  hasTextContent,
  ICON_GLYPH_PATTERN,
  PSEUDO_ELEMENTS,
  VOID_TAG_NAMES
} from "./util.js";
const SVG_TAG_NAME = "SVG";
const ICON_CLASS_DELIMITER = "-";
const DEFAULT_SETTINGS = Object.freeze({
  iconClassPrefixes: Object.freeze([]),
  iconGlyphs: true,
  labelAttributeNames: DEFAULT_LABEL_ATTRIBUTE_NAMES,
  rawTextTagNames: Object.freeze(["IFRAME", "NOSCRIPT", "SCRIPT", "STYLE", "TEXTAREA", "TITLE"])
});
function getIconName(element, iconClassPrefixes) {
  for (const className of [...readProperty(element, "classList")].reverse()) {
    const iconClassPrefix = iconClassPrefixes.find((prefix) => className.startsWith(`${prefix}${ICON_CLASS_DELIMITER}`));
    if (iconClassPrefix === void 0) continue;
    return className.slice(iconClassPrefix.length + ICON_CLASS_DELIMITER.length);
  }
  return "";
}
function hasIconGlyph(element) {
  return PSEUDO_ELEMENTS.some((pseudoElement) => {
    const text = getGeneratedContent(element, pseudoElement).text.trim();
    return !!text && !text.replace(ICON_GLYPH_PATTERN, "").trim();
  });
}
function create(settings) {
  const iconClassPrefixes = settings.iconClassPrefixes ?? DEFAULT_SETTINGS.iconClassPrefixes;
  const iconGlyphs = settings.iconGlyphs ?? DEFAULT_SETTINGS.iconGlyphs;
  const labelAttributeNames = settings.labelAttributeNames ?? DEFAULT_SETTINGS.labelAttributeNames;
  const rawTextTagNames = (settings.rawTextTagNames ?? DEFAULT_SETTINGS.rawTextTagNames).map((tagName) => tagName.toUpperCase());
  return (liveElement, virtualElement) => {
    if (hasTagName(virtualElement, [SVG_TAG_NAME, ...VOID_TAG_NAMES, ...rawTextTagNames])) return;
    if (readProperty(virtualElement, "childElementCount")) return;
    if (hasTextContent(virtualElement, labelAttributeNames)) return;
    const iconName = getIconName(virtualElement, iconClassPrefixes);
    if (!iconName && !(iconGlyphs && hasIconGlyph(liveElement))) return;
    const alt = getLabel(liveElement, labelAttributeNames) ?? iconName;
    callMethod(virtualElement, "prepend", createImage(virtualElement, alt));
  };
}
var iconClass_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  iconClass_default as default
};
