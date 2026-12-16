import { callMethod } from "../util.dom.js";
import {
  configurable,
  getGeneratedContent,
  hasTagName,
  ICON_GLYPH_PATTERN,
  VOID_TAG_NAMES
} from "./util.js";
const RAW_TEXT_TAG_NAMES = ["SCRIPT", "STYLE"];
const PSEUDO_ELEMENT_INSERTIONS = [
  ["::before", "prepend"],
  ["::after", "append"]
];
const DEFAULT_SETTINGS = Object.freeze({
  altText: true
});
function getText(content, altText) {
  if (altText && content.alt !== null) return content.alt;
  if (!content.isComplete) return "";
  return content.text.replace(ICON_GLYPH_PATTERN, "");
}
function create(settings) {
  const altText = settings.altText ?? DEFAULT_SETTINGS.altText;
  return (liveElement, virtualElement) => {
    if (hasTagName(virtualElement, [...RAW_TEXT_TAG_NAMES, ...VOID_TAG_NAMES])) return;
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
