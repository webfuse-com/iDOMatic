import { type TransformCallback } from "../types.js";
import { callMethod, readProperty } from "../util.dom.js";
import { configurable, hasTagName } from "./util.js";


const INPUT_TAG_NAME: string = "INPUT";
const TEXTAREA_TAG_NAME: string = "TEXTAREA";
const OPTION_TAG_NAME: string = "OPTION";
const VALIDATED_TAG_NAMES: string[] = [ INPUT_TAG_NAME, TEXTAREA_TAG_NAME, "SELECT" ];
const CHECKABLE_INPUT_TYPES: string[] = [ "checkbox", "radio" ];
const INDETERMINATE_INPUT_TYPE: string = "checkbox";

const VALUE_ATTRIBUTE_NAME: string = "value";
const CHECKED_ATTRIBUTE_NAME: string = "checked";
const SELECTED_ATTRIBUTE_NAME: string = "selected";
const ARIA_CHECKED_ATTRIBUTE_NAME: string = "aria-checked";
const ARIA_INVALID_ATTRIBUTE_NAME: string = "aria-invalid";
const MIXED_VALUE: string = "mixed";
const TRUE_VALUE: string = "true";
// Invalid once the user interacted (or tried to submit): not merely by an empty required field
const USER_INVALID_SELECTOR: string = ":user-invalid";


export interface FormStateSettings {
    // Input types whose current value is not to be serialized (e.g., typed secrets)
    excludedInputTypes: readonly string[];
}


export const DEFAULT_SETTINGS: Readonly<FormStateSettings> = Object.freeze({
    excludedInputTypes: Object.freeze([
        "password",
        "file"
    ])
});


function hasAttribute(element: Element, attributeName: string): boolean {
    return callMethod<boolean>(element, "hasAttribute", attributeName);
}

function toggleAttribute(element: Element, attributeName: string, isPresent: boolean): void {
    callMethod<boolean>(element, "toggleAttribute", attributeName, isPresent);
}

function setAttribute(element: Element, attributeName: string, value: string): void {
    callMethod<void>(element, "setAttribute", attributeName, value);
}

function isUserInvalid(element: Element): boolean {
    try {
        return callMethod<boolean>(element, "matches", USER_INVALID_SELECTOR);
    } catch {
        // Unsupported selector
        return false;
    }
}

function normalizeInput(liveElement: Element, virtualElement: Element, excludedInputTypes: readonly string[]): void {
    const type: string = (readProperty<string>(liveElement, "type") ?? "").toLowerCase();

    if(excludedInputTypes.includes(type)) return;

    if(!CHECKABLE_INPUT_TYPES.includes(type)) {
        const value: string = readProperty<string>(liveElement, "value") ?? "";

        if(value !== readProperty<string>(liveElement, "defaultValue")) {
            setAttribute(virtualElement, VALUE_ATTRIBUTE_NAME, value);
        }

        return;
    }

    const isChecked: boolean = !!readProperty<boolean>(liveElement, "checked");

    if(isChecked !== !!readProperty<boolean>(liveElement, "defaultChecked")) {
        toggleAttribute(virtualElement, CHECKED_ATTRIBUTE_NAME, isChecked);
    }

    // No attribute of its own: shown as neither checked nor unchecked
    if(
        (type === INDETERMINATE_INPUT_TYPE)
        && readProperty<boolean>(liveElement, "indeterminate")
        && !hasAttribute(virtualElement, ARIA_CHECKED_ATTRIBUTE_NAME)
    ) {
        setAttribute(virtualElement, ARIA_CHECKED_ATTRIBUTE_NAME, MIXED_VALUE);
    }
}

function normalizeTextarea(liveElement: Element, virtualElement: Element): void {
    const value: string = readProperty<string>(liveElement, "value") ?? "";

    // Its initial value is its text
    if(value !== readProperty<string>(liveElement, "defaultValue")) {
        callMethod<void>(virtualElement, "replaceChildren", value);
    }
}

function normalizeOption(liveElement: Element, virtualElement: Element): void {
    const isSelected: boolean = !!readProperty<boolean>(liveElement, "selected");

    if(isSelected !== !!readProperty<boolean>(liveElement, "defaultSelected")) {
        toggleAttribute(virtualElement, SELECTED_ATTRIBUTE_NAME, isSelected);
    }
}

function create(settings: Partial<FormStateSettings>): TransformCallback {
    const excludedInputTypes: readonly string[] = settings.excludedInputTypes ?? DEFAULT_SETTINGS.excludedInputTypes;

    return (liveElement: Element, virtualElement: Element): void => {
        // Off the live DOM: state is held by properties, not reflected to attributes
        if(hasTagName(virtualElement, [ INPUT_TAG_NAME ])) {
            normalizeInput(liveElement, virtualElement, excludedInputTypes);
        } else if(hasTagName(virtualElement, [ TEXTAREA_TAG_NAME ])) {
            normalizeTextarea(liveElement, virtualElement);
        } else if(hasTagName(virtualElement, [ OPTION_TAG_NAME ])) {
            normalizeOption(liveElement, virtualElement);
        }

        if(
            hasTagName(virtualElement, VALIDATED_TAG_NAMES)
            && !hasAttribute(virtualElement, ARIA_INVALID_ATTRIBUTE_NAME)
            && isUserInvalid(liveElement)
        ) {
            setAttribute(virtualElement, ARIA_INVALID_ATTRIBUTE_NAME, TRUE_VALUE);
        }
    };
}


/**
 * Make the current state of form controls their attributes (e.g., typed values, checked boxes, selected options).
 */
export default configurable<FormStateSettings>(create);