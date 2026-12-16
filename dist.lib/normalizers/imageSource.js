import { callMethod, readProperty } from "../util.dom.js";
import { configurable, hasTagName, IMAGE_TAG_NAME } from "./util.js";
const SOURCE_ATTRIBUTE_NAME = "src";
const DEFAULT_SETTINGS = Object.freeze({});
function create(_settings) {
  return (liveElement, virtualElement) => {
    if (!hasTagName(virtualElement, [IMAGE_TAG_NAME])) return;
    const currentSource = readProperty(liveElement, "currentSrc") ?? "";
    if (!currentSource || currentSource === readProperty(liveElement, SOURCE_ATTRIBUTE_NAME)) return;
    callMethod(virtualElement, "setAttribute", SOURCE_ATTRIBUTE_NAME, currentSource);
  };
}
var imageSource_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  imageSource_default as default
};
