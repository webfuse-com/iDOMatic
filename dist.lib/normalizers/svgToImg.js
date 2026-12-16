import { callMethod, getOwnerDocument, getTagName, readProperty } from "../util.dom.js";
import { DEFAULT_LABEL_ATTRIBUTE_NAMES, getLabel } from "./util.js";
const SVG_TAG_NAME = "SVG";
const SVG_LABEL_TAG_NAMES = ["title", "desc"];
const ALT_ATTRIBUTE_NAME = "alt";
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
function withSettings(settings = {}) {
  const labelAttributeNames = settings.labelAttributeNames ?? DEFAULT_SETTINGS.labelAttributeNames;
  return (liveElement, virtualElement) => {
    if (getTagName(virtualElement).toUpperCase() !== SVG_TAG_NAME) return;
    const label = getLabelElementText(virtualElement) || (getLabel(liveElement, labelAttributeNames) ?? "");
    const image = callMethod(getOwnerDocument(virtualElement), "createElement", "img");
    if (label) {
      callMethod(image, "setAttribute", ALT_ATTRIBUTE_NAME, label);
    }
    return image;
  };
}
var svgToImg_default = withSettings();
export {
  DEFAULT_SETTINGS,
  svgToImg_default as default,
  withSettings
};
