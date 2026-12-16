import { configurable } from "../util.callback.js";
import { callMethod, ELEMENT_NODE, getComputedStyleOf, getOwnerDocument, getTagName, readProperty, TEXT_NODE } from "../util.dom.js";
const LABELLEDBY_ATTRIBUTE_NAME = "aria-labelledby";
const LABELLEDBY_PROPERTY_NAME = "ariaLabelledByElements";
const NON_RENDERED_TAG_NAMES = ["HEAD", "LINK", "META", "NOSCRIPT", "SCRIPT", "STYLE", "TEMPLATE", "TITLE"];
const ID_SEPARATOR_PATTERN = /\s+/;
const SELECTOR_ESCAPE_PATTERN = /["\\]/g;
const CONTENT_STRING_PATTERN = /"((?:[^"\\]|\\.)*)"/g;
const CSS_ESCAPE_PATTERN = /\\([0-9a-fA-F]{1,6}) ?|\\(.)/g;
const ALT_TEXT_DELIMITER = "/";
const ICON_GLYPH_PATTERN = /[\uE000-\uF8FF\u{F0000}-\u{FFFFD}\u{100000}-\u{10FFFD}]/gu;
const PSEUDO_ELEMENTS = ["::before", "::after"];
const IMAGE_TAG_NAME = "IMG";
const ALT_ATTRIBUTE_NAME = "alt";
const VOID_TAG_NAMES = [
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
  "WBR"
];
const DEFAULT_LABEL_ATTRIBUTE_NAMES = Object.freeze([
  "aria-labelledby",
  "aria-label",
  "title"
]);
function hasTagName(element, tagNames) {
  return tagNames.includes(getTagName(element).toUpperCase());
}
function getAttributeText(element, attributeName) {
  return (callMethod(element, "getAttribute", attributeName) ?? "").trim();
}
function hasRenderedText(node, labelAttributeNames) {
  for (const child of readProperty(node, "childNodes")) {
    const nodeType = readProperty(child, "nodeType");
    if (nodeType === TEXT_NODE) {
      if ((child.nodeValue ?? "").trim()) return true;
      continue;
    }
    if (nodeType !== ELEMENT_NODE) continue;
    if (hasTagName(child, NON_RENDERED_TAG_NAMES)) continue;
    if (labelAttributeNames.some((name) => !!getAttributeText(child, name.toLowerCase()))) return true;
    if (hasRenderedText(child, labelAttributeNames)) return true;
  }
  return false;
}
function hasTextContent(element, labelAttributeNames) {
  return hasRenderedText(element, labelAttributeNames) || [...callMethod(element, "getElementsByTagName", IMAGE_TAG_NAME.toLowerCase())].some((image) => !!getAttributeText(image, ALT_ATTRIBUTE_NAME));
}
function getStringsText(value) {
  return [...value.matchAll(CONTENT_STRING_PATTERN)].map((match) => match[1].replace(CSS_ESCAPE_PATTERN, (_, hex, char) => {
    return hex !== void 0 ? String.fromCodePoint(parseInt(hex, 16)) : char;
  })).join("");
}
function hasStringsOnly(value) {
  return !value.replace(CONTENT_STRING_PATTERN, "").trim();
}
function getAltTextDelimiterIndex(value) {
  let isInString = false;
  for (let i = 0; i < value.length; i++) {
    const char = value[i];
    if (char === "\\") {
      i++;
      continue;
    }
    if (char === '"') isInString = !isInString;
    if (!isInString && char === ALT_TEXT_DELIMITER) return i;
  }
  return -1;
}
function getGeneratedContent(element, pseudoElement) {
  const value = getComputedStyleOf(element, pseudoElement)?.content ?? "";
  const delimiterIndex = getAltTextDelimiterIndex(value);
  if (delimiterIndex < 0) {
    return {
      text: getStringsText(value),
      isComplete: hasStringsOnly(value),
      alt: null
    };
  }
  const contentValue = value.slice(0, delimiterIndex);
  return {
    text: getStringsText(contentValue),
    isComplete: hasStringsOnly(contentValue),
    alt: getStringsText(value.slice(delimiterIndex + ALT_TEXT_DELIMITER.length))
  };
}
function createImage(element, alt) {
  const image = callMethod(getOwnerDocument(element), "createElement", IMAGE_TAG_NAME.toLowerCase());
  if (alt) {
    callMethod(image, "setAttribute", ALT_ATTRIBUTE_NAME, alt);
  }
  return image;
}
function getText(element) {
  return (readProperty(element, "textContent") ?? "").trim();
}
function getReflectedText(element) {
  const references = readProperty(element, LABELLEDBY_PROPERTY_NAME) ?? [];
  return references.map(getText).filter(Boolean).join(" ");
}
function getReferencedText(element, id) {
  const selector = `[id="${id.replace(SELECTOR_ESCAPE_PATTERN, "\\$&")}"]`;
  const scopes = [callMethod(element, "getRootNode"), getOwnerDocument(element)];
  for (const scope of scopes) {
    for (const candidate of callMethod(scope, "querySelectorAll", selector)) {
      const text = getText(candidate);
      if (text) return text;
    }
  }
  return "";
}
function getLabel(element, labelAttributeNames) {
  for (const labelAttributeName of labelAttributeNames) {
    const attributeName = labelAttributeName.toLowerCase();
    if (attributeName === LABELLEDBY_ATTRIBUTE_NAME) {
      const reflectedText = getReflectedText(element);
      if (reflectedText) return reflectedText;
    }
    const value = getAttributeText(element, attributeName);
    if (!value) continue;
    if (attributeName !== LABELLEDBY_ATTRIBUTE_NAME) return value;
    const referencedText = value.split(ID_SEPARATOR_PATTERN).map((id) => getReferencedText(element, id)).filter(Boolean).join(" ");
    if (referencedText) return referencedText;
  }
  return null;
}
export {
  ALT_ATTRIBUTE_NAME,
  DEFAULT_LABEL_ATTRIBUTE_NAMES,
  ICON_GLYPH_PATTERN,
  IMAGE_TAG_NAME,
  PSEUDO_ELEMENTS,
  VOID_TAG_NAMES,
  configurable,
  createImage,
  getAttributeText,
  getGeneratedContent,
  getLabel,
  hasTagName,
  hasTextContent
};
