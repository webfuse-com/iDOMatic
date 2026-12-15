import { type ConfigurableTransformCallback, type TransformCallback } from "../types.js";
import { callMethod, getOwnerDocument, getTagName, readProperty } from "../util.dom.js";


const LABELLEDBY_ATTRIBUTE_NAME: string = "aria-labelledby";
const LABELLEDBY_PROPERTY_NAME: string = "ariaLabelledByElements";
const NON_RENDERED_TAG_NAMES: string[] = [ "HEAD", "LINK", "META", "NOSCRIPT", "SCRIPT", "STYLE", "TEMPLATE", "TITLE" ];

const ID_SEPARATOR_PATTERN: RegExp = /\s+/;
const SELECTOR_ESCAPE_PATTERN: RegExp = /["\\]/g;


export const IMAGE_TAG_NAME: string = "IMG";
export const ALT_ATTRIBUTE_NAME: string = "alt";
export const VOID_TAG_NAMES: string[] = [
    "AREA", "BASE", "BR", "COL", "EMBED", "HR", "IMG", "INPUT", "LINK", "META", "PARAM", "SOURCE", "TRACK", "WBR"
];

// In order of precedence
export const DEFAULT_LABEL_ATTRIBUTE_NAMES: readonly string[] = Object.freeze([
    "aria-labelledby",
    "aria-label",
    "title"
]);


/**
 * A callback with default settings, from which to compile one with custom settings.
 */
export function configurable<S>(create: (settings: Partial<S>) => TransformCallback): ConfigurableTransformCallback<S> {
    return Object.assign(create({}), {
        withSettings: (settings: Partial<S> = {}): TransformCallback => create(settings)
    });
}

export function hasTagName(element: Element, tagNames: string[]): boolean {
    return tagNames.includes(getTagName(element).toUpperCase());
}

export function getAttributeText(element: Element, attributeName: string): string {
    return (callMethod<string | null>(element, "getAttribute", attributeName) ?? "").trim();
}

function hasRenderedText(node: Node, labelAttributeNames: readonly string[]): boolean {
    for(const child of readProperty<NodeListOf<ChildNode>>(node, "childNodes") as NodeListOf<ChildNode>) {
        const nodeType: number = readProperty<number>(child, "nodeType") as number;

        if(nodeType === Node.TEXT_NODE) {
            if((child.nodeValue ?? "").trim()) return true;

            continue;
        }

        if(nodeType !== Node.ELEMENT_NODE) continue;
        if(hasTagName(child as Element, NON_RENDERED_TAG_NAMES)) continue;

        // Labels become content of descendants, visited after their ancestor
        if(labelAttributeNames.some((name: string) => !!getAttributeText(child as Element, name.toLowerCase()))) return true;

        if(hasRenderedText(child, labelAttributeNames)) return true;
    }

    return false;
}

export function hasTextContent(element: Element, labelAttributeNames: readonly string[]): boolean {
    // An image with an 'alt' reads as text
    return hasRenderedText(element, labelAttributeNames)
        || [ ...callMethod<HTMLCollectionOf<Element>>(element, "getElementsByTagName", IMAGE_TAG_NAME.toLowerCase()) ]
            .some((image: Element) => !!getAttributeText(image, ALT_ATTRIBUTE_NAME));
}

/**
 * An image of the given element's document: to be inserted into its DOM.
 */
export function createImage(element: Element, alt: string): Element {
    const image: Element = callMethod<Element>(getOwnerDocument(element), "createElement", IMAGE_TAG_NAME.toLowerCase());

    if(alt) {
        callMethod<void>(image, "setAttribute", ALT_ATTRIBUTE_NAME, alt);
    }

    return image;
}

function getText(element: Element): string {
    return (readProperty<string | null>(element, "textContent") ?? "").trim();
}

function getReflectedText(element: Element): string {
    // Unsupported: undefined
    const references: readonly Element[] = readProperty<readonly Element[] | null>(element, LABELLEDBY_PROPERTY_NAME) ?? [];

    return references
        .map(getText)
        .filter(Boolean)
        .join(" ");
}

function getReferencedText(element: Element, id: string): string {
    const selector: string = `[id="${id.replace(SELECTOR_ESCAPE_PATTERN, "\\$&")}"]`;
    // Own tree first: IDs are scoped to their shadow tree
    const scopes: Node[] = [ callMethod<Node>(element, "getRootNode"), getOwnerDocument(element) ];

    for(const scope of scopes) {
        for(const candidate of callMethod<NodeListOf<Element>>(scope, "querySelectorAll", selector)) {
            const text: string = getText(candidate);

            if(text) return text;
        }
    }

    return "";
}

/**
 * Text of the first label attribute with any, resolving references set from script, or IDs within the element's document.
 */
export function getLabel(element: Element, labelAttributeNames: readonly string[]): string | null {
    for(const labelAttributeName of labelAttributeNames) {
        // Lower case: attribute names are case-sensitive on non-HTML elements (e.g., SVG)
        const attributeName: string = labelAttributeName.toLowerCase();

        if(attributeName === LABELLEDBY_ATTRIBUTE_NAME) {
            // References set from script: no IDs in the DOM (the attribute is left empty)
            const reflectedText: string = getReflectedText(element);

            if(reflectedText) return reflectedText;
        }

        const value: string = getAttributeText(element, attributeName);

        if(!value) continue;
        if(attributeName !== LABELLEDBY_ATTRIBUTE_NAME) return value;

        // Where no reference resolves to text, the next attribute takes over
        const referencedText: string = value
            .split(ID_SEPARATOR_PATTERN)
            .map((id: string) => getReferencedText(element, id))
            .filter(Boolean)
            .join(" ");

        if(referencedText) return referencedText;
    }

    return null;
}