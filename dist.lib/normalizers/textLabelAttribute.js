import { callMethod } from "../util.dom.js";
import {
  ALT_ATTRIBUTE_NAME,
  configurable,
  DEFAULT_LABEL_ATTRIBUTE_NAMES,
  getAttributeText,
  getLabel,
  hasTagName,
  hasTextContent,
  IMAGE_TAG_NAME,
  VOID_TAG_NAMES
} from "./util.js";
const DEFAULT_SETTINGS = Object.freeze({
  labelAttributeNames: DEFAULT_LABEL_ATTRIBUTE_NAMES,
  rawTextTagNames: Object.freeze(["IFRAME", "NOSCRIPT", "SCRIPT", "STYLE", "TEXTAREA", "TITLE"])
});
function create(settings) {
  const labelAttributeNames = settings.labelAttributeNames ?? DEFAULT_SETTINGS.labelAttributeNames;
  const rawTextTagNames = (settings.rawTextTagNames ?? DEFAULT_SETTINGS.rawTextTagNames).map((tagName) => tagName.toUpperCase());
  return (liveElement, virtualElement) => {
    if (hasTagName(virtualElement, rawTextTagNames)) return;
    const label = getLabel(liveElement, labelAttributeNames);
    if (!label) return;
    if (hasTagName(virtualElement, [IMAGE_TAG_NAME])) {
      if (!getAttributeText(virtualElement, ALT_ATTRIBUTE_NAME)) {
        callMethod(virtualElement, "setAttribute", ALT_ATTRIBUTE_NAME, label);
      }
      return;
    }
    if (hasTagName(virtualElement, VOID_TAG_NAMES)) return;
    if (!hasTextContent(virtualElement, labelAttributeNames)) {
      callMethod(virtualElement, "prepend", label);
    }
  };
}
var textLabelAttribute_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  textLabelAttribute_default as default
};
