import {
  ELEMENT_NODE,
  getComputedStyleOf,
  getLiveCounterpart,
  getTagName,
  getVirtualShadowRoot,
  readProperty,
  TEXT_NODE
} from "../util.dom.js";
const RAW_TEXT_TAG_NAMES = ["SCRIPT", "STYLE"];
const WHITESPACE_PATTERN = /[ \t\n\f\r]+/g;
const SPACE_PATTERN = /[ \t\f\r]+/g;
const SPACES_AROUND_BREAK_PATTERN = / ?\n ?/g;
const LEADING_SPACE_PATTERN = /^ /;
const INLINE = "inline";
const NONE = "none";
const IN_BETWEEN = "in-between";
const NONE_DISPLAY = "none";
const INLINE_DISPLAYS = ["inline", "contents"];
const REPLACED_TAG_NAMES = [
  "AUDIO",
  "BR",
  "CANVAS",
  "EMBED",
  "IFRAME",
  "IMG",
  "INPUT",
  "MATH",
  "OBJECT",
  "SELECT",
  "SVG",
  "TEXTAREA",
  "VIDEO",
  "WBR"
];
const COLLAPSE = "collapse";
const PRESERVE_BREAKS = "preserve-breaks";
const LEGACY_COLLAPSE_KEYWORDS = {
  normal: COLLAPSE,
  nowrap: COLLAPSE,
  "pre-line": PRESERVE_BREAKS
};
function getCollapse(style) {
  const collapse = style.whiteSpaceCollapse;
  if (collapse) return collapse;
  return LEGACY_COLLAPSE_KEYWORDS[style.whiteSpace] ?? style.whiteSpace;
}
function collapseText(text, collapse) {
  return collapse === PRESERVE_BREAKS ? text.replace(SPACE_PATTERN, " ").replace(SPACES_AROUND_BREAK_PATTERN, "\n") : text.replace(WHITESPACE_PATTERN, " ");
}
function getFlow(element, collapse) {
  const liveElement = getLiveCounterpart(element);
  const style = liveElement && getComputedStyleOf(liveElement);
  if (!style) return IN_BETWEEN;
  if (style.display === NONE_DISPLAY) return NONE;
  if (!INLINE_DISPLAYS.includes(style.display) || REPLACED_TAG_NAMES.includes(getTagName(element).toUpperCase()) || getCollapse(style) !== collapse) return IN_BETWEEN;
  return INLINE;
}
function collapseRun(parent, collapse, run) {
  for (const child of readProperty(parent, "childNodes")) {
    const nodeType = readProperty(child, "nodeType");
    if (nodeType === ELEMENT_NODE) {
      const flow = getFlow(child, collapse);
      if (flow === INLINE) {
        collapseRun(child, collapse, run);
      } else if (flow === IN_BETWEEN) {
        run.isAfterSpace = false;
      }
      continue;
    }
    if (nodeType !== TEXT_NODE) continue;
    let text = collapseText(child.nodeValue ?? "", collapse);
    if (run.isAfterSpace) {
      text = text.replace(LEADING_SPACE_PATTERN, "");
    }
    if (text) {
      run.isAfterSpace = text.endsWith(" ");
    }
    if (text !== child.nodeValue) {
      child.nodeValue = text;
    }
  }
}
function whitespace_default(liveElement, virtualElement) {
  if (RAW_TEXT_TAG_NAMES.includes(getTagName(liveElement).toUpperCase())) return;
  const style = getComputedStyleOf(liveElement);
  if (!style) return;
  const collapse = getCollapse(style);
  if (collapse !== COLLAPSE && collapse !== PRESERVE_BREAKS) return;
  for (const root of [virtualElement, getVirtualShadowRoot(virtualElement)]) {
    root && collapseRun(root, collapse, { isAfterSpace: false });
  }
}
export {
  whitespace_default as default
};
