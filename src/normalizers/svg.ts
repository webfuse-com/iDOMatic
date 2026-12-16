import { type TransformCallback } from "../types.js";
import { callMethod, readProperty } from "../util.dom.js";
import { configurable, createImage, DEFAULT_LABEL_ATTRIBUTE_NAMES, getLabel, hasTagName } from "./util.js";


const SVG_TAG_NAME: string = "SVG";
// Label elements within an SVG, in order of precedence
const SVG_LABEL_TAG_NAMES: string[] = [ "title", "desc" ];


export interface SvgToImgSettings {
    // In order of precedence, where the SVG has no label element
    labelAttributeNames: readonly string[];
}


export const DEFAULT_SETTINGS: Readonly<SvgToImgSettings> = Object.freeze({
    labelAttributeNames: DEFAULT_LABEL_ATTRIBUTE_NAMES
});


function getLabelElementText(svgElement: Element): string {
    for(const labelTagName of SVG_LABEL_TAG_NAMES) {
        const labelElement: Element | null = callMethod<Element | null>(svgElement, "querySelector", labelTagName);
        const text: string = ((labelElement && readProperty<string | null>(labelElement, "textContent")) ?? "").trim();

        if(text) return text;
    }

    return "";
}

function create(settings: Partial<SvgToImgSettings>): TransformCallback {
    const labelAttributeNames: readonly string[] = settings.labelAttributeNames ?? DEFAULT_SETTINGS.labelAttributeNames;

    return (liveElement: Element, virtualElement: Element): Node | void => {
        if(!hasTagName(virtualElement, [ SVG_TAG_NAME ])) return;

        // Attributes off the live DOM: references resolve within the document, unaffected by transforms
        const label: string = getLabelElementText(virtualElement)
            || (getLabel(liveElement, labelAttributeNames) ?? "");

        return createImage(virtualElement, label);
    };
}


/**
 * Replace an SVG by an image, its label as 'alt'.
 */
export default configurable<SvgToImgSettings>(create);