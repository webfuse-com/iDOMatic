import { callMethod, getTagName } from "./util.dom.js";
const URL_ATTRIBUTE_NAMES = ["action", "cite", "formaction", "href", "poster", "src", "xlink:href"];
const OBJECT_TAG_NAME = "OBJECT";
const OBJECT_URL_ATTRIBUTE_NAME = "data";
const SRCSET_ATTRIBUTE_NAME = "srcset";
const PING_ATTRIBUTE_NAME = "ping";
const SRCSET_SEPARATOR_PATTERN = /^[\s,]*/;
const NON_WHITESPACE_PATTERN = /^\S+/;
const TRAILING_COMMAS_PATTERN = /,+$/;
const TOKEN_SEPARATOR_PATTERN = /(\s+)/;
const DATA_URL_PATTERN = /^\s*data:/i;
function rewriteSrcset(value, rewrite) {
  let result = "";
  let index = 0;
  while (index < value.length) {
    const separator = SRCSET_SEPARATOR_PATTERN.exec(value.slice(index))?.[0] ?? "";
    result += separator;
    index += separator.length;
    if (index >= value.length) break;
    let url = NON_WHITESPACE_PATTERN.exec(value.slice(index))?.[0] ?? "";
    index += url.length;
    const trailingCommas = TRAILING_COMMAS_PATTERN.exec(url)?.[0] ?? "";
    url = url.slice(0, url.length - trailingCommas.length);
    result += rewrite(url) + trailingCommas;
    if (trailingCommas) continue;
    let depth = 0;
    let end = index;
    for (; end < value.length; end++) {
      const char = value[end];
      if (char === "(") depth++;
      if (char === ")") depth = Math.max(0, depth - 1);
      if (char === "," && !depth) break;
    }
    result += value.slice(index, end);
    index = end;
  }
  return result;
}
function rewriteTokens(value, rewrite) {
  return value.split(TOKEN_SEPARATOR_PATTERN).map((part) => part.trim() ? rewrite(part) : part).join("");
}
function getSrcsetURLs(value) {
  const urls = [];
  rewriteSrcset(value, (url) => {
    urls.push(url);
    return url;
  });
  return urls;
}
function isDataURL(url) {
  return DATA_URL_PATTERN.test(url);
}
function rewriteURLAttributes(element, rewrite) {
  const rewrites = [
    ...URL_ATTRIBUTE_NAMES.concat(getTagName(element).toUpperCase() === OBJECT_TAG_NAME ? [OBJECT_URL_ATTRIBUTE_NAME] : []).map((name) => [
      name,
      (value, rewrite2) => rewrite2(value)
    ]),
    [SRCSET_ATTRIBUTE_NAME, rewriteSrcset],
    [PING_ATTRIBUTE_NAME, rewriteTokens]
  ];
  for (const [attributeName, rewriteValue] of rewrites) {
    const value = callMethod(element, "getAttribute", attributeName);
    if (value === null) continue;
    const rewrittenValue = rewriteValue(value, rewrite);
    if (rewrittenValue !== value) {
      callMethod(element, "setAttribute", attributeName, rewrittenValue);
    }
  }
}
export {
  getSrcsetURLs,
  isDataURL,
  rewriteURLAttributes
};
