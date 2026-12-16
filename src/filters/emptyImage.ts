import { type TransformCallback } from "../types.js";
import { configurable } from "../util.callback.js";
import { callMethod, getTagName, readProperty } from "../util.dom.js";


const HTML_NAMESPACE: string = "http://www.w3.org/1999/xhtml";
const IMAGE_TAG_NAME: string = "IMG";
const PICTURE_TAG_NAME: string = "PICTURE";
const SOURCE_ATTRIBUTE_NAMES: string[] = [ "src", "srcset" ];
// Of a source offered by a picture instead (e.g., '<source srcset="…">')
const PICTURE_SOURCE_SELECTOR: string = "source[srcset]";


export interface EmptyImageSettings {
    // Of a label: any non-empty one makes the image say something
    labelAttributeNames: readonly string[];
}


export const DEFAULT_SETTINGS: Readonly<EmptyImageSettings> = Object.freeze({
    labelAttributeNames: Object.freeze([ "alt", "aria-label", "aria-labelledby", "title" ])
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

function create(settings: Partial<EmptyImageSettings>): TransformCallback {
    const labelAttributeNames: readonly string[] = settings.labelAttributeNames ?? DEFAULT_SETTINGS.labelAttributeNames;

    return (_liveElement: Element, virtualElement: Element): null | void => {
        if(readProperty<string | null>(virtualElement, "namespaceURI") !== HTML_NAMESPACE) return;
        if(getTagName(virtualElement).toUpperCase() !== IMAGE_TAG_NAME) return;

        // Of something to tell what it shows: a source (e.g., a file name), or a label
        if(hasSource(virtualElement)) return;
        if(labelAttributeNames.some((attributeName: string) => hasValue(virtualElement, attributeName))) return;

        return null;
    };
}


/**
 * Remove images saying nothing: of neither a source nor a label (e.g., '<img>', '<img class="…">').
 */
export default configurable<EmptyImageSettings>(create);