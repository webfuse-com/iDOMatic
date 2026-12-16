import { type TransformCallback } from "../types.js";
import { configurable } from "../util.callback.js";
import { callMethod, getComputedStyleOf, getTagName, readProperty } from "../util.dom.js";


const HTML_NAMESPACE: string = "http://www.w3.org/1999/xhtml";
const IMAGE_TAG_NAME: string = "IMG";
const PICTURE_TAG_NAME: string = "PICTURE";
const SOURCE_ATTRIBUTE_NAMES: string[] = [ "src", "srcset" ];
// Of a source offered by a picture instead (e.g., '<source srcset="…">')
const PICTURE_SOURCE_SELECTOR: string = "source[srcset]";


export interface EmptyImageSettings {
    // Of a label: any non-empty one makes the image say something
    labelAttributeNames: readonly string[];
    // Of a source showing nothing: as large in either dimension at most (e.g., a tracking pixel)
    pixelSize: number;
}


export const DEFAULT_SETTINGS: Readonly<EmptyImageSettings> = Object.freeze({
    labelAttributeNames: Object.freeze([ "alt", "aria-label", "aria-labelledby", "title" ]),
    pixelSize: 1
});


function hasValue(element: Element, attributeName: string): boolean {
    return !!callMethod<string | null>(element, "getAttribute", attributeName)?.trim();
}

function hasSource(image: Element): boolean {
    if(SOURCE_ATTRIBUTE_NAMES.some((attributeName: string) => hasValue(image, attributeName))) return true;

    const parent: Element | null = readProperty<Element | null>(image, "parentElement") ?? null;

    if(!parent || (getTagName(parent).toUpperCase() !== PICTURE_TAG_NAME)) return false;

    return [ ...callMethod<NodeListOf<Element>>(parent, "querySelectorAll", PICTURE_SOURCE_SELECTOR) ]
        .some((source: Element) => hasValue(source, "srcset"));
}

function isWithin(width: number, height: number, pixelSize: number): boolean {
    return (width > 0) && (height > 0) && (width <= pixelSize) && (height <= pixelSize);
}

/**
 * Whether an image shows nothing but a pixel: by its attributes, or (live) by its natural or computed size.
 */
function isPixel(virtualImage: Element, liveImage: Element, pixelSize: number): boolean {
    const getAttributeSize = (attributeName: string): number => parseFloat(callMethod<string | null>(virtualImage, "getAttribute", attributeName) ?? "");

    if(isWithin(getAttributeSize("width"), getAttributeSize("height"), pixelSize)) return true;

    // Off the live image only: not of what a new one stands for (e.g., an SVG)
    if(getTagName(liveImage).toUpperCase() !== IMAGE_TAG_NAME) return false;

    // Natural: of the image loaded (e.g., a 1×1 GIF, even if stretched, as of one colour)
    if(isWithin(readProperty<number>(liveImage, "naturalWidth") ?? 0, readProperty<number>(liveImage, "naturalHeight") ?? 0, pixelSize)) return true;

    const style: CSSStyleDeclaration | null = getComputedStyleOf(liveImage);

    return !!style && isWithin(parseFloat(style.width), parseFloat(style.height), pixelSize);
}

function create(settings: Partial<EmptyImageSettings>): TransformCallback {
    const labelAttributeNames: readonly string[] = settings.labelAttributeNames ?? DEFAULT_SETTINGS.labelAttributeNames;
    const pixelSize: number = settings.pixelSize ?? DEFAULT_SETTINGS.pixelSize;

    return (liveElement: Element, virtualElement: Element): null | void => {
        if(readProperty<string | null>(virtualElement, "namespaceURI") !== HTML_NAMESPACE) return;
        if(getTagName(virtualElement).toUpperCase() !== IMAGE_TAG_NAME) return;

        // Of something to tell what it shows: a source (e.g., a file name), but not of a pixel (e.g., tracking), or a label
        if(hasSource(virtualElement) && !isPixel(virtualElement, liveElement, pixelSize)) return;
        if(labelAttributeNames.some((attributeName: string) => hasValue(virtualElement, attributeName))) return;

        return null;
    };
}


/**
 * Remove images saying nothing: of neither a source nor a label (e.g., '<img>', '<img class="…">'), a pixel as of no source.
 */
export default configurable<EmptyImageSettings>(create);