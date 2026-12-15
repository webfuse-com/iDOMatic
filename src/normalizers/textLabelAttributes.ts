import { type TransformCallback } from "../types.js";
import { callMethod, getTagName, readProperty } from "../util.dom.js";
import { DEFAULT_LABEL_ATTRIBUTE_NAMES, getAttributeText, getLabel } from "./util.js";


// Text that is not rendered as such: a label would become part of it
const RAW_TEXT_TAG_NAMES: string[] = [ "SCRIPT", "STYLE" ];
const VOID_TAG_NAMES: string[] = [
    "AREA", "BASE", "BR", "COL", "EMBED", "HR", "IMG", "INPUT", "LINK", "META", "PARAM", "SOURCE", "TRACK", "WBR"
];
const NON_RENDERED_TAG_NAMES: string[] = [ "HEAD", "LINK", "META", "NOSCRIPT", "SCRIPT", "STYLE", "TEMPLATE", "TITLE" ];
const IMAGE_TAG_NAME: string = "IMG";
const ALT_ATTRIBUTE_NAME: string = "alt";


export interface TextLabelAttributesSettings {
    // In order of precedence
    labelAttributeNames: readonly string[];
}


export const DEFAULT_SETTINGS: Readonly<TextLabelAttributesSettings> = Object.freeze({
    labelAttributeNames: DEFAULT_LABEL_ATTRIBUTE_NAMES
});


function hasTagName(element: Element, tagNames: string[]): boolean {
    return tagNames.includes(getTagName(element).toUpperCase());
}

function hasRenderedText(node: Node): boolean {
    for(const child of readProperty<NodeListOf<ChildNode>>(node, "childNodes") as NodeListOf<ChildNode>) {
        const nodeType: number = readProperty<number>(child, "nodeType") as number;

        if(nodeType === Node.TEXT_NODE) {
            if((child.nodeValue ?? "").trim()) return true;

            continue;
        }

        if(nodeType !== Node.ELEMENT_NODE) continue;
        if(hasTagName(child as Element, NON_RENDERED_TAG_NAMES)) continue;

        if(hasRenderedText(child)) return true;
    }

    return false;
}

function hasTextContent(element: Element): boolean {
    // An image with an 'alt' reads as text
    return hasRenderedText(element)
        || [ ...callMethod<HTMLCollectionOf<Element>>(element, "getElementsByTagName", IMAGE_TAG_NAME.toLowerCase()) ]
            .some((image: Element) => !!getAttributeText(image, ALT_ATTRIBUTE_NAME));
}


/**
 * Turn text-label attributes into content: text of an element without any, or 'alt' of an image without one.
 */
export function withSettings(settings: Partial<TextLabelAttributesSettings> = {}): TransformCallback {
    const labelAttributeNames: readonly string[] = settings.labelAttributeNames ?? DEFAULT_SETTINGS.labelAttributeNames;

    return (liveElement: Element, virtualElement: Element): void => {
        if(hasTagName(virtualElement, RAW_TEXT_TAG_NAMES)) return;

        // Off the live DOM: references resolve within the document, unaffected by transforms
        const label: string | null = getLabel(liveElement, labelAttributeNames);

        if(!label) return;

        if(hasTagName(virtualElement, [ IMAGE_TAG_NAME ])) {
            if(!getAttributeText(virtualElement, ALT_ATTRIBUTE_NAME)) {
                callMethod<void>(virtualElement, "setAttribute", ALT_ATTRIBUTE_NAME, label);
            }

            return;
        }

        if(hasTagName(virtualElement, VOID_TAG_NAMES)) return;

        if(!hasTextContent(virtualElement)) {
            callMethod<void>(virtualElement, "prepend", label);
        }
    };
}

export default withSettings();