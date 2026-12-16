import { configurable } from "../util.callback.js";
import { callMethod, getComputedStyleOf, getTagName, readProperty } from "../util.dom.js";
const HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
const IMAGE_TAG_NAME = "IMG";
const PICTURE_TAG_NAME = "PICTURE";
const SOURCE_ATTRIBUTE_NAMES = ["src", "srcset"];
const PICTURE_SOURCE_SELECTOR = "source[srcset]";
const DEFAULT_SETTINGS = Object.freeze({
  labelAttributeNames: Object.freeze(["alt", "aria-label", "aria-labelledby", "title"]),
  pixelSize: 1
});
function hasValue(element, attributeName) {
  return !!callMethod(element, "getAttribute", attributeName)?.trim();
}
function hasSource(image) {
  if (SOURCE_ATTRIBUTE_NAMES.some((attributeName) => hasValue(image, attributeName))) return true;
  const parent = readProperty(image, "parentElement") ?? null;
  if (!parent || getTagName(parent).toUpperCase() !== PICTURE_TAG_NAME) return false;
  return [...callMethod(parent, "querySelectorAll", PICTURE_SOURCE_SELECTOR)].some((source) => hasValue(source, "srcset"));
}
function isWithin(width, height, pixelSize) {
  return width > 0 && height > 0 && width <= pixelSize && height <= pixelSize;
}
function isPixel(virtualImage, liveImage, pixelSize) {
  const getAttributeSize = (attributeName) => parseFloat(callMethod(virtualImage, "getAttribute", attributeName) ?? "");
  if (isWithin(getAttributeSize("width"), getAttributeSize("height"), pixelSize)) return true;
  if (getTagName(liveImage).toUpperCase() !== IMAGE_TAG_NAME) return false;
  if (isWithin(readProperty(liveImage, "naturalWidth") ?? 0, readProperty(liveImage, "naturalHeight") ?? 0, pixelSize)) return true;
  const style = getComputedStyleOf(liveImage);
  return !!style && isWithin(parseFloat(style.width), parseFloat(style.height), pixelSize);
}
function create(settings) {
  const labelAttributeNames = settings.labelAttributeNames ?? DEFAULT_SETTINGS.labelAttributeNames;
  const pixelSize = settings.pixelSize ?? DEFAULT_SETTINGS.pixelSize;
  return (liveElement, virtualElement) => {
    if (readProperty(virtualElement, "namespaceURI") !== HTML_NAMESPACE) return;
    if (getTagName(virtualElement).toUpperCase() !== IMAGE_TAG_NAME) return;
    if (hasSource(virtualElement) && !isPixel(virtualElement, liveElement, pixelSize)) return;
    if (labelAttributeNames.some((attributeName) => hasValue(virtualElement, attributeName))) return;
    return null;
  };
}
var emptyImage_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  emptyImage_default as default
};
