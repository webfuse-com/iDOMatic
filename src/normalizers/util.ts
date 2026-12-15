import { callMethod, getOwnerDocument, readProperty } from "../util.dom.js";


const LABELLEDBY_ATTRIBUTE_NAME: string = "aria-labelledby";

const ID_SEPARATOR_PATTERN: RegExp = /\s+/;
const SELECTOR_ESCAPE_PATTERN: RegExp = /["\\]/g;


// In order of precedence
export const DEFAULT_LABEL_ATTRIBUTE_NAMES: readonly string[] = Object.freeze([
    "aria-labelledby",
    "aria-label",
    "title"
]);


export function getAttributeText(element: Element, attributeName: string): string {
    return (callMethod<string | null>(element, "getAttribute", attributeName) ?? "").trim();
}

function getReferencedText(element: Element, id: string): string {
    const selector: string = `[id="${id.replace(SELECTOR_ESCAPE_PATTERN, "\\$&")}"]`;
    // Own tree first: IDs are scoped to their shadow tree
    const scopes: Node[] = [ callMethod<Node>(element, "getRootNode"), getOwnerDocument(element) ];

    for(const scope of scopes) {
        for(const candidate of callMethod<NodeListOf<Element>>(scope, "querySelectorAll", selector)) {
            const text: string = (readProperty<string | null>(candidate, "textContent") ?? "").trim();

            if(text) return text;
        }
    }

    return "";
}

/**
 * Text of the first label attribute with any, resolving ID references within the element's document.
 */
export function getLabel(element: Element, labelAttributeNames: readonly string[]): string | null {
    for(const labelAttributeName of labelAttributeNames) {
        // Lower case: attribute names are case-sensitive on non-HTML elements (e.g., SVG)
        const attributeName: string = labelAttributeName.toLowerCase();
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