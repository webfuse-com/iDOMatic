import { type TransformCallback } from "../types.js";
import { callMethod, readProperty } from "../util.dom.js";
import {
    configurable,
    createImage,
    DEFAULT_LABEL_ATTRIBUTE_NAMES,
    getGeneratedContent,
    getLabel,
    hasTagName,
    hasTextContent,
    ICON_GLYPH_PATTERN,
    PSEUDO_ELEMENTS,
    VOID_TAG_NAMES
} from "./util.js";


const SVG_TAG_NAME: string = "SVG";
const ICON_CLASS_DELIMITER: string = "-";


export interface IconClassSettings {
    // Icon font class prefixes, without delimiter (e.g., 'fa' for 'fa-house')
    iconClassPrefixes: readonly string[];
    // Icon font glyphs generated before or after the element, where no icon class names the icon
    iconGlyphs: boolean;
    // In order of precedence, over the icon name
    labelAttributeNames: readonly string[];
    // Not to be added to: of text not rendered as markup, or not as such (e.g., a textarea's value)
    rawTextTagNames: readonly string[];
}


export const DEFAULT_SETTINGS: Readonly<IconClassSettings> = Object.freeze({
    iconClassPrefixes: Object.freeze([]),
    iconGlyphs: true,
    labelAttributeNames: DEFAULT_LABEL_ATTRIBUTE_NAMES,
    rawTextTagNames: Object.freeze([ "IFRAME", "NOSCRIPT", "SCRIPT", "STYLE", "TEXTAREA", "TITLE" ])
});


function getIconName(element: Element, iconClassPrefixes: readonly string[]): string {
    // Last class first: the icon follows modifier classes of the same prefix (e.g., 'fa-solid fa-house')
    for(const className of [ ...readProperty<DOMTokenList>(element, "classList") as DOMTokenList ].reverse()) {
        const iconClassPrefix: string | undefined = iconClassPrefixes
            .find((prefix: string) => className.startsWith(`${prefix}${ICON_CLASS_DELIMITER}`));

        if(iconClassPrefix === undefined) continue;

        return className.slice(iconClassPrefix.length + ICON_CLASS_DELIMITER.length);
    }

    return "";
}

function hasIconGlyph(element: Element): boolean {
    return PSEUDO_ELEMENTS
        .some((pseudoElement: string) => {
            const text: string = getGeneratedContent(element, pseudoElement).text.trim();

            // Glyphs only: text next to them is generated text
            return !!text && !text.replace(ICON_GLYPH_PATTERN, "").trim();
        });
}

function create(settings: Partial<IconClassSettings>): TransformCallback {
    const iconClassPrefixes: readonly string[] = settings.iconClassPrefixes ?? DEFAULT_SETTINGS.iconClassPrefixes;
    const iconGlyphs: boolean = settings.iconGlyphs ?? DEFAULT_SETTINGS.iconGlyphs;
    const labelAttributeNames: readonly string[] = settings.labelAttributeNames ?? DEFAULT_SETTINGS.labelAttributeNames;
    const rawTextTagNames: readonly string[] = (settings.rawTextTagNames ?? DEFAULT_SETTINGS.rawTextTagNames)
        .map((tagName: string) => tagName.toUpperCase());

    return (liveElement: Element, virtualElement: Element): void => {
        // No content to add to: void, raw text (e.g., a textarea's value), or SVG
        if(hasTagName(virtualElement, [ SVG_TAG_NAME, ...VOID_TAG_NAMES, ...rawTextTagNames ])) return;

        // Constant-time check first: the text check walks the subtree
        if(readProperty<number>(virtualElement, "childElementCount")) return;
        if(hasTextContent(virtualElement, labelAttributeNames)) return;

        const iconName: string = getIconName(virtualElement, iconClassPrefixes);

        // Off the live DOM: styles are computed for it only
        if(!iconName && !(iconGlyphs && hasIconGlyph(liveElement))) return;

        // Off the live DOM: references resolve within the document, unaffected by transforms
        const alt: string = getLabel(liveElement, labelAttributeNames) ?? iconName;

        // Into the element: its tag, role and references remain
        callMethod<void>(virtualElement, "prepend", createImage(virtualElement, alt));
    };
}


/**
 * Give an icon font element an image, its label or icon name as 'alt'.
 */
export default configurable<IconClassSettings>(create);