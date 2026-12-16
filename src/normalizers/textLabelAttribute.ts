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


// Text that is not rendered as such: a label would become part of it
const RAW_TEXT_TAG_NAMES: string[] = [ "SCRIPT", "STYLE" ];


export interface TextLabelAttributesSettings {
    // In order of precedence
    labelAttributeNames: readonly string[];
}


export const DEFAULT_SETTINGS: Readonly<TextLabelAttributesSettings> = Object.freeze({
    labelAttributeNames: DEFAULT_LABEL_ATTRIBUTE_NAMES
});


function create(settings: Partial<TextLabelAttributesSettings>): TransformCallback {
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

        if(!hasTextContent(virtualElement, labelAttributeNames)) {
            callMethod<void>(virtualElement, "prepend", label);
        }
    };
}


/**
 * Turn text-label attributes into content: text of an element without any, or 'alt' of an image without one.
 */
export default configurable<TextLabelAttributesSettings>(create);