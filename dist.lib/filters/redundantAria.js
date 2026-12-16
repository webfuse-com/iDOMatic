import { configurable } from "../util.callback.js";
import { callMethod, ELEMENT_NODE, getTagName, readProperty, TEXT_NODE } from "../util.dom.js";
const HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
const WHITESPACE_PATTERN = /[ \t\n\f\r]+/g;
const HEADING_PATTERN = /^H([1-6])$/;
const DEFAULT_VALUES = {
  "aria-autocomplete": "none",
  "aria-busy": "false",
  "aria-current": "false",
  "aria-disabled": "false",
  "aria-haspopup": "false",
  "aria-hidden": "false",
  "aria-invalid": "false",
  "aria-modal": "false",
  "aria-multiline": "false",
  "aria-multiselectable": "false",
  "aria-readonly": "false",
  "aria-required": "false",
  "aria-sort": "none"
};
const NATIVE_STATES = [
  ["aria-disabled", "disabled", ["BUTTON", "FIELDSET", "INPUT", "OPTGROUP", "OPTION", "SELECT", "TEXTAREA"]],
  ["aria-hidden", "hidden", ["*"]],
  ["aria-multiselectable", "multiple", ["SELECT"]],
  ["aria-readonly", "readonly", ["INPUT", "TEXTAREA"]],
  ["aria-required", "required", ["INPUT", "SELECT", "TEXTAREA"]]
];
const TRUE_VALUE = "true";
const MIXED_VALUE = "mixed";
const CHECKABLE_INPUT_TYPES = ["checkbox", "radio"];
const DEFAULT_SETTINGS = Object.freeze({});
function getAttribute(element, attributeName) {
  return callMethod(element, "getAttribute", attributeName);
}
function normalize(value) {
  return (value ?? "").replace(WHITESPACE_PATTERN, " ").trim();
}
function getValue(element, attributeName) {
  return normalize(getAttribute(element, attributeName)).toLowerCase();
}
function getRedundantAttributeNames(element) {
  const redundant = [];
  const isHTML = readProperty(element, "namespaceURI") === HTML_NAMESPACE;
  const tagName = getTagName(element).toUpperCase();
  for (const [attributeName, defaultValue] of Object.entries(DEFAULT_VALUES)) {
    if (getValue(element, attributeName) === defaultValue) {
      redundant.push(attributeName);
    }
  }
  if (!isHTML) return redundant;
  for (const [attributeName, nativeAttributeName, tagNames] of NATIVE_STATES) {
    if ((tagNames.includes("*") || tagNames.includes(tagName)) && getValue(element, attributeName) === TRUE_VALUE && callMethod(element, "hasAttribute", nativeAttributeName)) {
      redundant.push(attributeName);
    }
  }
  if (tagName === "INPUT" && CHECKABLE_INPUT_TYPES.includes(getValue(element, "type")) && getAttribute(element, "aria-checked") !== null && getValue(element, "aria-checked") !== MIXED_VALUE) {
    redundant.push("aria-checked");
  }
  if (tagName === "OPTION" && getAttribute(element, "aria-selected") !== null) {
    redundant.push("aria-selected");
  }
  const headingLevel = HEADING_PATTERN.exec(tagName)?.[1];
  if (headingLevel && getValue(element, "aria-level") === headingLevel) {
    redundant.push("aria-level");
  }
  const placeholder = getAttribute(element, "placeholder");
  if (placeholder !== null && normalize(getAttribute(element, "aria-placeholder")) === normalize(placeholder)) {
    redundant.push("aria-placeholder");
  }
  if (tagName === "IMG" && getAttribute(element, "alt") !== null) {
    const alt = normalize(getAttribute(element, "alt"));
    if (alt && normalize(getAttribute(element, "aria-label")) === alt) {
      redundant.push("aria-label");
    }
  }
  return redundant;
}
function getContentText(node) {
  let text = "";
  for (const child of readProperty(node, "childNodes")) {
    const nodeType = readProperty(child, "nodeType");
    if (nodeType === TEXT_NODE) {
      text += child.nodeValue ?? "";
    } else if (nodeType === ELEMENT_NODE) {
      text += getTagName(child).toUpperCase() === "IMG" ? ` ${getAttribute(child, "alt") ?? ""} ` : getContentText(child);
    }
  }
  return text;
}
function getRepeatedNameAttributeNames(element) {
  const text = normalize(getContentText(element));
  if (!text) return [];
  return ["aria-label", "title"].filter((attributeName) => normalize(getAttribute(element, attributeName)) === text);
}
function create(_settings) {
  return (_liveElement, virtualElement) => {
    const attributeNames = /* @__PURE__ */ new Set([
      ...getRedundantAttributeNames(virtualElement),
      ...getRepeatedNameAttributeNames(virtualElement)
    ]);
    for (const attributeName of attributeNames) {
      callMethod(virtualElement, "removeAttribute", attributeName);
    }
  };
}
var redundantAria_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  redundantAria_default as default
};
