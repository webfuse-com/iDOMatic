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


const PSEUDO_ELEMENT_INSERTIONS: [ string, string ][] = [
    [ "::before", "prepend" ],
    [ "::after", "append" ]
];


export interface GeneratedTextSettings {
    // Alternative text over the content it stands for (e.g., 'Favorite' for 'content: "★" / "Favorite"')
    altText: boolean;
    // Not to be written into: of text not rendered as markup, or not as such (e.g., a textarea's value)
    rawTextTagNames: readonly string[];
}


export const DEFAULT_SETTINGS: Readonly<GeneratedTextSettings> = Object.freeze({
    altText: true,
    rawTextTagNames: Object.freeze([ "IFRAME", "NOSCRIPT", "SCRIPT", "STYLE", "TEXTAREA", "TITLE" ])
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
    const rawTextTagNames: readonly string[] = (settings.rawTextTagNames ?? DEFAULT_SETTINGS.rawTextTagNames)
        .map((tagName: string) => tagName.toUpperCase());

    return (liveElement: Element, virtualElement: Element): void => {
        // Without content of their own, no pseudo-elements are generated
        if(hasTagName(virtualElement, [ ...rawTextTagNames, ...VOID_TAG_NAMES ])) return;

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