import {
  ELEMENT_NODE,
  getComputedStyleOf,
  getLiveCounterpart,
  getTagName,
  getVirtualShadowRoot,
  readProperty,
  TEXT_NODE
} from "../util.dom.js";
const RAW_TEXT_TAG_NAMES = ["IFRAME", "NOSCRIPT", "SCRIPT", "STYLE", "TEXTAREA", "TITLE"];
const WHITESPACE_PATTERN = /[ \t\n\f\r]+/g;
const SPACE_PATTERN = /[ \t\f\r]+/g;
const SPACES_AROUND_BREAK_PATTERN = / ?\n ?/g;
const LEADING_SPACE_PATTERN = /^ /;
const INLINE = "inline";
const NONE = "none";
const LINE_EDGE = "line-edge";
const IN_BETWEEN = "in-between";
const NONE_DISPLAY = "none";
const CONTENTS_DISPLAY = "contents";
const INLINE_DISPLAY_PREFIX = "inline";
const INLINE_DISPLAYS = ["inline", CONTENTS_DISPLAY];
const LINE_BREAK_TAG_NAMES = ["BR"];
const REPLACED_TAG_NAMES = [
  "AUDIO",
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
const TRAILING_SPACE_PATTERN = / $/;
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
function isBlockContainer(style) {
  return !INLINE_DISPLAYS.includes(style.display) && style.display !== NONE_DISPLAY;
}
function getFlow(element, collapse) {
  const liveElement = getLiveCounterpart(element);
  const style = liveElement && getComputedStyleOf(liveElement);
  if (!style?.display) return IN_BETWEEN;
  if (style.display === NONE_DISPLAY) return NONE;
  const tagName = getTagName(element).toUpperCase();
  if (LINE_BREAK_TAG_NAMES.includes(tagName)) return LINE_EDGE;
  if (!style.display.startsWith(INLINE_DISPLAY_PREFIX) && style.display !== CONTENTS_DISPLAY) return LINE_EDGE;
  if (!INLINE_DISPLAYS.includes(style.display) || REPLACED_TAG_NAMES.includes(tagName) || getCollapse(style) !== collapse) return IN_BETWEEN;
  return INLINE;
}
function endLine(run) {
  const text = run.lastText?.nodeValue ?? "";
  if (run.lastText && TRAILING_SPACE_PATTERN.test(text)) {
    run.lastText.nodeValue = text.replace(TRAILING_SPACE_PATTERN, "");
  }
  run.lastText = null;
  run.isAfterSpace = true;
}
function collapseRun(parent, collapse, run) {
  for (const child of readProperty(parent, "childNodes")) {
    const nodeType = readProperty(child, "nodeType");
    if (nodeType === ELEMENT_NODE) {
      const flow = getFlow(child, collapse);
      if (flow === INLINE) {
        collapseRun(child, collapse, run);
      } else if (flow === LINE_EDGE) {
        endLine(run);
      } else if (flow === IN_BETWEEN) {
        run.isAfterSpace = false;
        run.lastText = null;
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
      run.lastText = child;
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
  const isBlock = isBlockContainer(style);
  for (const root of [virtualElement, getVirtualShadowRoot(virtualElement)]) {
    if (!root) continue;
    const run = { isAfterSpace: isBlock, lastText: null };
    collapseRun(root, collapse, run);
    isBlock && endLine(run);
  }
}
export {
  whitespace_default as default
};
