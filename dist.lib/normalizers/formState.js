import { callMethod, readProperty } from "../util.dom.js";
import { configurable, hasTagName } from "./util.js";
const INPUT_TAG_NAME = "INPUT";
const TEXTAREA_TAG_NAME = "TEXTAREA";
const OPTION_TAG_NAME = "OPTION";
const VALIDATED_TAG_NAMES = [INPUT_TAG_NAME, TEXTAREA_TAG_NAME, "SELECT"];
const CHECKABLE_INPUT_TYPES = ["checkbox", "radio"];
const INDETERMINATE_INPUT_TYPE = "checkbox";
const VALUE_ATTRIBUTE_NAME = "value";
const CHECKED_ATTRIBUTE_NAME = "checked";
const SELECTED_ATTRIBUTE_NAME = "selected";
const ARIA_CHECKED_ATTRIBUTE_NAME = "aria-checked";
const ARIA_INVALID_ATTRIBUTE_NAME = "aria-invalid";
const MIXED_VALUE = "mixed";
const TRUE_VALUE = "true";
const USER_INVALID_SELECTOR = ":user-invalid";
const DEFAULT_SETTINGS = Object.freeze({
  excludedInputTypes: Object.freeze([
    "password",
    "file"
  ])
});
function hasAttribute(element, attributeName) {
  return callMethod(element, "hasAttribute", attributeName);
}
function toggleAttribute(element, attributeName, isPresent) {
  callMethod(element, "toggleAttribute", attributeName, isPresent);
}
function setAttribute(element, attributeName, value) {
  callMethod(element, "setAttribute", attributeName, value);
}
function isUserInvalid(element) {
  try {
    return callMethod(element, "matches", USER_INVALID_SELECTOR);
  } catch {
    return false;
  }
}
function normalizeInput(liveElement, virtualElement, excludedInputTypes) {
  const type = (readProperty(liveElement, "type") ?? "").toLowerCase();
  if (excludedInputTypes.includes(type)) return;
  if (!CHECKABLE_INPUT_TYPES.includes(type)) {
    const value = readProperty(liveElement, "value") ?? "";
    if (value !== readProperty(liveElement, "defaultValue")) {
      setAttribute(virtualElement, VALUE_ATTRIBUTE_NAME, value);
    }
    return;
  }
  const isChecked = !!readProperty(liveElement, "checked");
  if (isChecked !== !!readProperty(liveElement, "defaultChecked")) {
    toggleAttribute(virtualElement, CHECKED_ATTRIBUTE_NAME, isChecked);
  }
  if (type === INDETERMINATE_INPUT_TYPE && readProperty(liveElement, "indeterminate") && !hasAttribute(virtualElement, ARIA_CHECKED_ATTRIBUTE_NAME)) {
    setAttribute(virtualElement, ARIA_CHECKED_ATTRIBUTE_NAME, MIXED_VALUE);
  }
}
function normalizeTextarea(liveElement, virtualElement) {
  const value = readProperty(liveElement, "value") ?? "";
  if (value !== readProperty(liveElement, "defaultValue")) {
    callMethod(virtualElement, "replaceChildren", value);
  }
}
function normalizeOption(liveElement, virtualElement) {
  const isSelected = !!readProperty(liveElement, "selected");
  if (isSelected !== !!readProperty(liveElement, "defaultSelected")) {
    toggleAttribute(virtualElement, SELECTED_ATTRIBUTE_NAME, isSelected);
  }
}
function create(settings) {
  const excludedInputTypes = settings.excludedInputTypes ?? DEFAULT_SETTINGS.excludedInputTypes;
  return (liveElement, virtualElement) => {
    if (hasTagName(virtualElement, [INPUT_TAG_NAME])) {
      normalizeInput(liveElement, virtualElement, excludedInputTypes);
    } else if (hasTagName(virtualElement, [TEXTAREA_TAG_NAME])) {
      normalizeTextarea(liveElement, virtualElement);
    } else if (hasTagName(virtualElement, [OPTION_TAG_NAME])) {
      normalizeOption(liveElement, virtualElement);
    }
    if (hasTagName(virtualElement, VALIDATED_TAG_NAMES) && !hasAttribute(virtualElement, ARIA_INVALID_ATTRIBUTE_NAME) && isUserInvalid(liveElement)) {
      setAttribute(virtualElement, ARIA_INVALID_ATTRIBUTE_NAME, TRUE_VALUE);
    }
  };
}
var formState_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  formState_default as default
};
