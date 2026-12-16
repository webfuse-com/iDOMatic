import { type TransformCallback } from "../types.js";
import { callMethod } from "../util.dom.js";
import {
    ALT_ATTRIBUTE_NAME,
    configurable,
    DEFAULT_LABEL_ATTRIBUTE_NAMES,
    getAttributeText,
    getLabel,
    hasTagName,
    hasTextContent,
    IMAGE_TAG_NAME,
    VOID_TAG_NAMES
} from "./util.js";




export interface TextLabelAttributeSettings {
    // In order of precedence
    labelAttributeNames: readonly string[];
    // Not to be written into: of text not rendered as markup, or not as such (e.g., a textarea's value)
    rawTextTagNames: readonly string[];
}


export const DEFAULT_SETTINGS: Readonly<TextLabelAttributeSettings> = Object.freeze({
    labelAttributeNames: DEFAULT_LABEL_ATTRIBUTE_NAMES,
    rawTextTagNames: Object.freeze([ "IFRAME", "NOSCRIPT", "SCRIPT", "STYLE", "TEXTAREA", "TITLE" ])
});


function create(settings: Partial<TextLabelAttributeSettings>): TransformCallback {
    const labelAttributeNames: readonly string[] = settings.labelAttributeNames ?? DEFAULT_SETTINGS.labelAttributeNames;
    const rawTextTagNames: readonly string[] = (settings.rawTextTagNames ?? DEFAULT_SETTINGS.rawTextTagNames)
        .map((tagName: string) => tagName.toUpperCase());

    return (liveElement: Element, virtualElement: Element): void => {
        if(hasTagName(virtualElement, rawTextTagNames)) return;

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

        if(!hasTextContent(virtualElement, labelAttributeNames)) {
            callMethod<void>(virtualElement, "prepend", label);
        }
    };
}


/**
 * Turn text-label attributes into content: text of an element without any, or 'alt' of an image without one.
 */
export default configurable<TextLabelAttributeSettings>(create);