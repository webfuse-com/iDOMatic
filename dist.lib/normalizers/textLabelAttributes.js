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
const RAW_TEXT_TAG_NAMES = ["SCRIPT", "STYLE"];
const DEFAULT_SETTINGS = Object.freeze({
  labelAttributeNames: DEFAULT_LABEL_ATTRIBUTE_NAMES
});
function create(settings) {
  const labelAttributeNames = settings.labelAttributeNames ?? DEFAULT_SETTINGS.labelAttributeNames;
  return (liveElement, virtualElement) => {
    if (hasTagName(virtualElement, RAW_TEXT_TAG_NAMES)) return;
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
var textLabelAttributes_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  textLabelAttributes_default as default
};
