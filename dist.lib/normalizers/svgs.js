import { callMethod, readProperty } from "../util.dom.js";
import { configurable, createImage, DEFAULT_LABEL_ATTRIBUTE_NAMES, getLabel, hasTagName } from "./util.js";
const SVG_TAG_NAME = "SVG";
const SVG_LABEL_TAG_NAMES = ["title", "desc"];
const DEFAULT_SETTINGS = Object.freeze({
  labelAttributeNames: DEFAULT_LABEL_ATTRIBUTE_NAMES
});
function getLabelElementText(svgElement) {
  for (const labelTagName of SVG_LABEL_TAG_NAMES) {
    const labelElement = callMethod(svgElement, "querySelector", labelTagName);
    const text = ((labelElement && readProperty(labelElement, "textContent")) ?? "").trim();
    if (text) return text;
  }
  return "";
}
function create(settings) {
  const labelAttributeNames = settings.labelAttributeNames ?? DEFAULT_SETTINGS.labelAttributeNames;
  return (liveElement, virtualElement) => {
    if (!hasTagName(virtualElement, [SVG_TAG_NAME])) return;
    const label = getLabelElementText(virtualElement) || (getLabel(liveElement, labelAttributeNames) ?? "");
    return createImage(virtualElement, label);
  };
}
var svgs_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  svgs_default as default
};
