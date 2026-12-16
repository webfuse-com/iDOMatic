import { rewriteURLAttributes } from "../util.url.js";
import { configurable } from "./util.js";
const DATA_URL_PATTERN = /^(\s*data:)([^,]*),([\s\S]*)$/i;
const DEFAULT_SETTINGS = Object.freeze({
  maxDataLength: 0,
  placeholder: "\u2026"
});
function create(settings) {
  const maxDataLength = settings.maxDataLength ?? DEFAULT_SETTINGS.maxDataLength;
  const placeholder = settings.placeholder ?? DEFAULT_SETTINGS.placeholder;
  return (_liveElement, virtualElement) => {
    rewriteURLAttributes(virtualElement, (url) => {
      const match = DATA_URL_PATTERN.exec(url);
      if (!match || match[3].length <= maxDataLength || match[3] === placeholder) return url;
      return `${match[1]}${match[2]},${placeholder}`;
    });
  };
}
var dataURL_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  dataURL_default as default
};
