import { callMethod, readProperty } from "../util.dom.js";
import { configurable, hasTagName } from "./util.js";
const URL_ATTRIBUTE_NAMES = ["action", "cite", "formaction", "href", "poster", "src", "xlink:href"];
const OBJECT_TAG_NAME = "OBJECT";
const OBJECT_URL_ATTRIBUTE_NAME = "data";
const SRCSET_ATTRIBUTE_NAME = "srcset";
const PING_ATTRIBUTE_NAME = "ping";
const RELATIVIZED_PROTOCOLS = ["file:", "http:", "https:"];
const ABSOLUTE_URL_PATTERN = /^\s*(?:[a-z][a-z\d+.-]*:|\/\/)/i;
const SRCSET_URL_PATTERN = /(^|,)(\s*)([^\s,][^\s]*?)(?=,|\s|$)/g;
const WHITESPACE_PATTERN = /(\s+)/;
const AMBIGUOUS_PATH_PATTERN = /^(?:[^/?#]*:|\/\/)/;
const DEFAULT_SETTINGS = Object.freeze({});
function getDirectory(pathname) {
  return pathname.slice(0, pathname.lastIndexOf("/") + 1);
}
function relativize(value, base) {
  if (!ABSOLUTE_URL_PATTERN.test(value) || !URL.canParse(value.trim(), base.href)) return value;
  const url = new URL(value.trim(), base.href);
  if (!RELATIVIZED_PROTOCOLS.includes(url.protocol) || url.protocol !== base.protocol || url.host !== base.host || url.username || url.password) return value;
  if (url.pathname === base.pathname && url.search === base.search && url.hash) return url.hash;
  const directory = getDirectory(base.pathname);
  const path = url.pathname.startsWith(directory) ? url.pathname.slice(directory.length) || "./" : url.pathname;
  if (AMBIGUOUS_PATH_PATTERN.test(path)) return path === url.pathname ? value : `./${path}${url.search}${url.hash}`;
  return `${path}${url.search}${url.hash}`;
}
function relativizeSrcset(value, base) {
  return value.replace(SRCSET_URL_PATTERN, (_, separator, whitespace, url) => {
    return `${separator}${whitespace}${relativize(url, base)}`;
  });
}
function relativizePing(value, base) {
  return value.split(WHITESPACE_PATTERN).map((part) => part.trim() ? relativize(part, base) : part).join("");
}
function create(_settings) {
  return (liveElement, virtualElement) => {
    const baseUri = readProperty(liveElement, "baseURI") ?? null;
    if (!baseUri || !URL.canParse(baseUri)) return;
    const base = new URL(baseUri);
    const rewrites = [
      ...URL_ATTRIBUTE_NAMES.map((name) => [name, relativize]),
      ...hasTagName(virtualElement, [OBJECT_TAG_NAME]) ? [[OBJECT_URL_ATTRIBUTE_NAME, relativize]] : [],
      [SRCSET_ATTRIBUTE_NAME, relativizeSrcset],
      [PING_ATTRIBUTE_NAME, relativizePing]
    ];
    for (const [attributeName, rewrite] of rewrites) {
      const value = callMethod(virtualElement, "getAttribute", attributeName);
      if (value === null) continue;
      const relativeValue = rewrite(value, base);
      if (relativeValue !== value) {
        callMethod(virtualElement, "setAttribute", attributeName, relativeValue);
      }
    }
  };
}
var url_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  url_default as default
};
