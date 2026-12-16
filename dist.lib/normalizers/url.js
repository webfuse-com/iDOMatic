import { readProperty } from "../util.dom.js";
import { rewriteURLAttributes } from "../util.url.js";
import { configurable } from "./util.js";
const RELATIVIZED_PROTOCOLS = ["file:", "http:", "https:"];
const ABSOLUTE_URL_PATTERN = /^\s*(?:[a-z][a-z\d+.-]*:|\/\/)/i;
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
function create(_settings) {
  return (liveElement, virtualElement) => {
    const baseUri = readProperty(liveElement, "baseURI") ?? null;
    if (!baseUri || !URL.canParse(baseUri)) return;
    const base = new URL(baseUri);
    rewriteURLAttributes(virtualElement, (url) => relativize(url, base));
  };
}
var url_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  url_default as default
};
