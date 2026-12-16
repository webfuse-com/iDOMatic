import { callMethod } from "../util.dom.js";
import {
  configurable,
  getGeneratedContent,
  hasTagName,
  ICON_GLYPH_PATTERN,
  VOID_TAG_NAMES
} from "./util.js";
const PSEUDO_ELEMENT_INSERTIONS = [
  ["::before", "prepend"],
  ["::after", "append"]
];
const DEFAULT_SETTINGS = Object.freeze({
  altText: true,
  rawTextTagNames: Object.freeze(["IFRAME", "NOSCRIPT", "SCRIPT", "STYLE", "TEXTAREA", "TITLE"])
});
function getText(content, altText) {
  if (altText && content.alt !== null) return content.alt;
  if (!content.isComplete) return "";
  return content.text.replace(ICON_GLYPH_PATTERN, "");
}
function create(settings) {
  const altText = settings.altText ?? DEFAULT_SETTINGS.altText;
  const rawTextTagNames = (settings.rawTextTagNames ?? DEFAULT_SETTINGS.rawTextTagNames).map((tagName) => tagName.toUpperCase());
  return (liveElement, virtualElement) => {
    if (hasTagName(virtualElement, [...rawTextTagNames, ...VOID_TAG_NAMES])) return;
    for (const [pseudoElement, insertion] of PSEUDO_ELEMENT_INSERTIONS) {
      const text = getText(getGeneratedContent(liveElement, pseudoElement), altText);
      if (!text.trim()) continue;
      callMethod(virtualElement, insertion, text);
    }
  };
}
var generatedText_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  generatedText_default as default
};
