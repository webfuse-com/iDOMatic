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


export interface IconClassToImgSettings {
    // Icon font class prefixes, without delimiter (e.g., 'fa' for 'fa-house')
    iconClassPrefixes: readonly string[];
    // Icon font glyphs generated before or after the element, where no icon class names the icon
    iconGlyphs: boolean;
    // In order of precedence, over the icon name
    labelAttributeNames: readonly string[];
}


export const DEFAULT_SETTINGS: Readonly<IconClassToImgSettings> = Object.freeze({
    iconClassPrefixes: Object.freeze([]),
    iconGlyphs: true,
    labelAttributeNames: DEFAULT_LABEL_ATTRIBUTE_NAMES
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

function create(settings: Partial<IconClassToImgSettings>): TransformCallback {
    const iconClassPrefixes: readonly string[] = settings.iconClassPrefixes ?? DEFAULT_SETTINGS.iconClassPrefixes;
    const iconGlyphs: boolean = settings.iconGlyphs ?? DEFAULT_SETTINGS.iconGlyphs;
    const labelAttributeNames: readonly string[] = settings.labelAttributeNames ?? DEFAULT_SETTINGS.labelAttributeNames;

    return (liveElement: Element, virtualElement: Element): void => {
        if(hasTagName(virtualElement, [ SVG_TAG_NAME, ...VOID_TAG_NAMES ])) return;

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
export default configurable<IconClassToImgSettings>(create);