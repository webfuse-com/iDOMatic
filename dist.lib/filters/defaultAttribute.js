import { configurable } from "../util.callback.js";
import { callMethod, getTagName, readProperty } from "../util.dom.js";
const HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
const GLOBAL_KEY = "*";
const TOKEN_SEPARATOR_PATTERN = /[ \t\n\f\r]+/;
const JAVASCRIPT_TYPES = [
  "application/ecmascript",
  "application/javascript",
  "application/x-ecmascript",
  "application/x-javascript",
  "text/ecmascript",
  "text/javascript",
  "text/jscript",
  "text/x-ecmascript",
  "text/x-javascript"
];
const DEFAULTS = {
  [GLOBAL_KEY]: {
    contenteditable: { values: ["inherit"] },
    draggable: { values: ["auto"] }
  },
  A: {
    target: { values: ["_self"] }
  },
  AREA: {
    shape: { values: ["rect"] },
    target: { values: ["_self"] }
  },
  BASE: {
    target: { values: ["_self"] }
  },
  BUTTON: {
    type: { values: ["submit"] }
  },
  CANVAS: {
    height: { values: ["150"] },
    width: { values: ["300"] }
  },
  COL: {
    span: { values: ["1"] }
  },
  COLGROUP: {
    span: { values: ["1"] }
  },
  FORM: {
    autocomplete: { values: ["on"] },
    enctype: { values: ["application/x-www-form-urlencoded"] },
    method: { values: ["get"] },
    target: { values: ["_self"] }
  },
  IFRAME: {
    loading: { values: ["eager"] }
  },
  IMG: {
    decoding: { values: ["auto"] },
    fetchpriority: { values: ["auto"] },
    loading: { values: ["eager"] }
  },
  INPUT: {
    type: { values: ["text"] }
  },
  LINK: {
    media: { values: ["all"] },
    // Of style sheets only: otherwise a hint of the resource's type
    type: { values: ["text/css"], applies: (element) => hasToken(element, "rel", "stylesheet") }
  },
  METER: {
    max: { values: ["1"] },
    min: { values: ["0"] }
  },
  OL: {
    // Reversed: counting down from the number of items instead
    start: { values: ["1"], applies: (element) => !hasAttribute(element, "reversed") },
    type: { values: ["1"] }
  },
  PROGRESS: {
    max: { values: ["1"] }
  },
  SCRIPT: {
    type: { values: JAVASCRIPT_TYPES }
  },
  SELECT: {
    // Multiple: four by default instead
    size: { values: ["1"], applies: (element) => !hasAttribute(element, "multiple") }
  },
  STYLE: {
    media: { values: ["all"] },
    type: { values: ["text/css"] }
  },
  TD: {
    colspan: { values: ["1"] },
    rowspan: { values: ["1"] }
  },
  TEXTAREA: {
    cols: { values: ["20"] },
    rows: { values: ["2"] },
    wrap: { values: ["soft"] }
  },
  TH: {
    colspan: { values: ["1"] },
    rowspan: { values: ["1"] },
    scope: { values: ["auto"] }
  },
  TRACK: {
    kind: { values: ["subtitles"] }
  }
};
const DEFAULT_SETTINGS = Object.freeze({});
function hasAttribute(element, attributeName) {
  return callMethod(element, "hasAttribute", attributeName);
}
function hasToken(element, attributeName, token) {
  return (callMethod(element, "getAttribute", attributeName) ?? "").toLowerCase().split(TOKEN_SEPARATOR_PATTERN).includes(token);
}
function create(_settings) {
  return (_liveElement, virtualElement) => {
    if (readProperty(virtualElement, "namespaceURI") !== HTML_NAMESPACE) return;
    const defaults = {
      ...DEFAULTS[GLOBAL_KEY],
      ...DEFAULTS[getTagName(virtualElement).toUpperCase()] ?? {}
    };
    for (const [attributeName, { values, applies }] of Object.entries(defaults)) {
      const value = callMethod(virtualElement, "getAttribute", attributeName);
      if (value === null || !values.includes(value.trim().toLowerCase())) continue;
      if (applies && !applies(virtualElement)) continue;
      callMethod(virtualElement, "removeAttribute", attributeName);
    }
  };
}
var defaultAttribute_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  defaultAttribute_default as default
};
