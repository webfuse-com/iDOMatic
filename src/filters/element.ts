import { type TransformCallback } from "../types.js";
import { configurable } from "../util.callback.js";
import { callMethod, getTagName } from "../util.dom.js";


const SCRIPT_TAG_NAME: string = "SCRIPT";
const LINK_TAG_NAME: string = "LINK";
const TYPE_ATTRIBUTE_NAME: string = "type";
const REL_ATTRIBUTE_NAME: string = "rel";
const TOKEN_SEPARATOR_PATTERN: RegExp = /[ \t\n\f\r]+/;


export interface ElementSettings {
    // Removed along with their content, by tag: by default of no content to the reader (e.g., scripts, styles)
    tagNames: readonly string[];
    // Removed along with their content, by selector (e.g., '.ad', '[data-cookie-banner]'): of the virtual element as it is
    selectors: readonly string[];
    // Scripts kept by type: of data on the content (e.g., JSON-LD)
    preservedScriptTypes: readonly string[];
    // Links removed by relation: to resources only (e.g., style sheets, icons), not of a meaning (e.g., 'canonical')
    resourceLinkRelations: readonly string[];
}


export const DEFAULT_SETTINGS: Readonly<ElementSettings> = Object.freeze({
    tagNames: Object.freeze([ "NOSCRIPT", "SCRIPT", "STYLE", "TEMPLATE" ]),
    selectors: Object.freeze([]),
    preservedScriptTypes: Object.freeze([ "application/ld+json" ]),
    resourceLinkRelations: Object.freeze([
        "apple-touch-icon", "dns-prefetch", "icon", "manifest", "mask-icon", "modulepreload",
        "preconnect", "prefetch", "preload", "shortcut", "stylesheet"
    ])
});


function getAttributeTokens(element: Element, attributeName: string): string[] {
    return (callMethod<string | null>(element, "getAttribute", attributeName) ?? "")
        .toLowerCase()
        .split(TOKEN_SEPARATOR_PATTERN)
        .filter(Boolean);
}

function create(settings: Partial<ElementSettings>): TransformCallback {
    const tagNames: readonly string[] = (settings.tagNames ?? DEFAULT_SETTINGS.tagNames)
        .map((tagName: string) => tagName.toUpperCase());
    const preservedScriptTypes: readonly string[] = (settings.preservedScriptTypes ?? DEFAULT_SETTINGS.preservedScriptTypes)
        .map((type: string) => type.toLowerCase());
    const resourceLinkRelations: readonly string[] = (settings.resourceLinkRelations ?? DEFAULT_SETTINGS.resourceLinkRelations)
        .map((relation: string) => relation.toLowerCase());
    // One selector of all: matched at once
    const selector: string = (settings.selectors ?? DEFAULT_SETTINGS.selectors).join(", ");

    return (_liveElement: Element, virtualElement: Element): null | void => {
        // As it is: after the transforms of its children, and the callbacks before (e.g., an attribute removed)
        if(selector && callMethod<boolean>(virtualElement, "matches", selector)) return null;

        // Upper case: tag names of non-HTML elements are not (e.g., SVG 'style')
        const tagName: string = getTagName(virtualElement).toUpperCase();

        if(tagName === LINK_TAG_NAME) {
            const relations: string[] = getAttributeTokens(virtualElement, REL_ATTRIBUTE_NAME);

            // Of resources only: any relation of a meaning keeps it (e.g., 'canonical')
            if(relations.length && relations.every((relation: string) => resourceLinkRelations.includes(relation))) return null;

            return;
        }

        if(!tagNames.includes(tagName)) return;

        if(
            (tagName === SCRIPT_TAG_NAME)
            && preservedScriptTypes.includes(getAttributeTokens(virtualElement, TYPE_ATTRIBUTE_NAME).join(" "))
        ) return;

        return null;
    };
}


/**
 * Remove elements: by default of no content to the reader (scripts, not of data on the content; styles, inert templates, and
 * links to resources), any by configuration (by tag, or selector).
 */
export default configurable<ElementSettings>(create);
