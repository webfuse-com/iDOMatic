import { type TransformCallback } from "../types.js";
import { configurable } from "../util.callback.js";
import { callMethod, ELEMENT_NODE, getTagName, readProperty, TEXT_NODE } from "../util.dom.js";


const HTML_NAMESPACE: string = "http://www.w3.org/1999/xhtml";
// As collapsed by HTML: not any Unicode whitespace (e.g., no-break spaces)
const WHITESPACE_PATTERN: RegExp = /[ \t\n\f\r]+/g;
const HEADING_PATTERN: RegExp = /^H([1-6])$/;

// Of the same meaning as their absence, whatever the role (e.g., not 'aria-live', whose default depends on it)
const DEFAULT_VALUES: Record<string, string> = {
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
// States as native attributes already: by the elements those apply to ('*' of all, as 'hidden')
const NATIVE_STATES: [ string, string, string[] ][] = [
    [ "aria-disabled", "disabled", [ "BUTTON", "FIELDSET", "INPUT", "OPTGROUP", "OPTION", "SELECT", "TEXTAREA" ] ],
    [ "aria-hidden", "hidden", [ "*" ] ],
    [ "aria-multiselectable", "multiple", [ "SELECT" ] ],
    [ "aria-readonly", "readonly", [ "INPUT", "TEXTAREA" ] ],
    [ "aria-required", "required", [ "INPUT", "SELECT", "TEXTAREA" ] ]
];
const TRUE_VALUE: string = "true";
const MIXED_VALUE: string = "mixed";
const CHECKABLE_INPUT_TYPES: string[] = [ "checkbox", "radio" ];


// No settings as of yet: configurable as all callbacks
export interface RedundantAriaSettings {}


export const DEFAULT_SETTINGS: Readonly<RedundantAriaSettings> = Object.freeze({});


function getAttribute(element: Element, attributeName: string): string | null {
    return callMethod<string | null>(element, "getAttribute", attributeName);
}

function normalize(value: string | null): string {
    return (value ?? "").replace(WHITESPACE_PATTERN, " ").trim();
}

function getValue(element: Element, attributeName: string): string {
    return normalize(getAttribute(element, attributeName)).toLowerCase();
}

/**
 * Attributes of no meaning beyond what the element states otherwise.
 */
function getRedundantAttributeNames(element: Element): string[] {
    const redundant: string[] = [];
    const isHTML: boolean = readProperty<string | null>(element, "namespaceURI") === HTML_NAMESPACE;
    const tagName: string = getTagName(element).toUpperCase();

    for(const [ attributeName, defaultValue ] of Object.entries(DEFAULT_VALUES)) {
        if(getValue(element, attributeName) === defaultValue) {
            redundant.push(attributeName);
        }
    }

    if(!isHTML) return redundant;

    for(const [ attributeName, nativeAttributeName, tagNames ] of NATIVE_STATES) {
        if(
            (tagNames.includes("*") || tagNames.includes(tagName))
            && (getValue(element, attributeName) === TRUE_VALUE)
            && callMethod<boolean>(element, "hasAttribute", nativeAttributeName)
        ) {
            redundant.push(attributeName);
        }
    }

    // Native state authoritative: but for 'mixed', as of no native attribute (e.g., an indeterminate checkbox)
    if(
        (tagName === "INPUT")
        && CHECKABLE_INPUT_TYPES.includes(getValue(element, "type"))
        && (getAttribute(element, "aria-checked") !== null)
        && (getValue(element, "aria-checked") !== MIXED_VALUE)
    ) {
        redundant.push("aria-checked");
    }

    if((tagName === "OPTION") && (getAttribute(element, "aria-selected") !== null)) {
        redundant.push("aria-selected");
    }

    const headingLevel: string | undefined = HEADING_PATTERN.exec(tagName)?.[1];

    if(headingLevel && (getValue(element, "aria-level") === headingLevel)) {
        redundant.push("aria-level");
    }

    const placeholder: string | null = getAttribute(element, "placeholder");

    if((placeholder !== null) && (normalize(getAttribute(element, "aria-placeholder")) === normalize(placeholder))) {
        redundant.push("aria-placeholder");
    }

    if((tagName === "IMG") && (getAttribute(element, "alt") !== null)) {
        const alt: string = normalize(getAttribute(element, "alt"));

        if(alt && (normalize(getAttribute(element, "aria-label")) === alt)) {
            redundant.push("aria-label");
        }
    }

    return redundant;
}

/**
 * Text of an element's content as named by it: of images their 'alt' (e.g., an image for an SVG).
 */
function getContentText(node: Node): string {
    let text: string = "";

    for(const child of readProperty<NodeListOf<ChildNode>>(node, "childNodes") as NodeListOf<ChildNode>) {
        const nodeType: number = readProperty<number>(child, "nodeType") as number;

        if(nodeType === TEXT_NODE) {
            text += child.nodeValue ?? "";
        } else if(nodeType === ELEMENT_NODE) {
            text += (getTagName(child as Element).toUpperCase() === "IMG")
                ? ` ${getAttribute(child as Element, "alt") ?? ""} `
                : getContentText(child);
        }
    }

    return text;
}

/**
 * Names stating the text the element has (of the virtual DOM: as left by previous transforms, e.g., labels as text).
 */
function getRepeatedNameAttributeNames(element: Element): string[] {
    const text: string = normalize(getContentText(element));

    if(!text) return [];

    return [ "aria-label", "title" ]
        .filter((attributeName: string) => normalize(getAttribute(element, attributeName)) === text);
}

function create(_settings: Partial<RedundantAriaSettings>): TransformCallback {
    return (_liveElement: Element, virtualElement: Element): void => {
        const attributeNames: Set<string> = new Set([
            ...getRedundantAttributeNames(virtualElement),
            ...getRepeatedNameAttributeNames(virtualElement)
        ]);

        for(const attributeName of attributeNames) {
            callMethod<void>(virtualElement, "removeAttribute", attributeName);
        }
    };
}


/**
 * Remove ARIA stating what is stated already: default values, native states, or names repeating the text.
 */
export default configurable<RedundantAriaSettings>(create);
