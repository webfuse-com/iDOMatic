import { type TransformCallback } from "../types.js";
import { callMethod } from "../util.dom.js";
import {
    configurable,
    type GeneratedContent,
    getGeneratedContent,
    hasTagName,
    ICON_GLYPH_PATTERN,
    VOID_TAG_NAMES
} from "./util.js";


// Text that is not rendered as such: generated content is not part of it
const RAW_TEXT_TAG_NAMES: string[] = [ "SCRIPT", "STYLE" ];
const PSEUDO_ELEMENT_INSERTIONS: [ string, string ][] = [
    [ "::before", "prepend" ],
    [ "::after", "append" ]
];


export interface GeneratedTextSettings {
    // Alternative text over the content it stands for (e.g., 'Favorite' for 'content: "★" / "Favorite"')
    altText: boolean;
}


export const DEFAULT_SETTINGS: Readonly<GeneratedTextSettings> = Object.freeze({
    altText: true
});


function getText(content: GeneratedContent, altText: boolean): string {
    if(altText && (content.alt !== null)) return content.alt;

    // Partly computed only (e.g., '.' of 'counter(item) "."'): of no meaning without the rest
    if(!content.isComplete) return "";

    // Icon font glyphs: to images, as icons
    return content.text.replace(ICON_GLYPH_PATTERN, "");
}

function create(settings: Partial<GeneratedTextSettings>): TransformCallback {
    const altText: boolean = settings.altText ?? DEFAULT_SETTINGS.altText;

    return (liveElement: Element, virtualElement: Element): void => {
        // Without content of their own, no pseudo-elements are generated
        if(hasTagName(virtualElement, [ ...RAW_TEXT_TAG_NAMES, ...VOID_TAG_NAMES ])) return;

        for(const [ pseudoElement, insertion ] of PSEUDO_ELEMENT_INSERTIONS) {
            // Off the live DOM: styles are computed for it only
            const text: string = getText(getGeneratedContent(liveElement, pseudoElement), altText);

            if(!text.trim()) continue;

            callMethod<void>(virtualElement, insertion, text);
        }
    };
}


/**
 * Turn text generated before or after an element into its content.
 */
export default configurable<GeneratedTextSettings>(create);
