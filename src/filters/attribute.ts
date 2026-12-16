import { type TransformCallback } from "../types.js";
import { configurable } from "../util.callback.js";
import { callMethod, readProperty } from "../util.dom.js";


export interface AttributeSettings {
    // Removed by name: by default instructions to the browser, not on the content (e.g., 'nonce', 'style')
    attributeNames: readonly string[];
    // Removed by pattern: by default event handlers (code) and attributes of frameworks (e.g., 'data-v-1a2b3c')
    attributePatterns: readonly RegExp[];
}


export const DEFAULT_SETTINGS: Readonly<AttributeSettings> = Object.freeze({
    attributeNames: Object.freeze([
        // Presentation
        "style",
        // Loading and security
        "blocking", "crossorigin", "decoding", "elementtiming", "fetchpriority", "integrity", "loading", "nonce", "referrerpolicy",
        // Frameworks
        "data-reactid", "data-reactroot", "ng-version", "x-cloak"
    ]),
    attributePatterns: Object.freeze([
        // Event handlers: code
        /^on/,
        // Frameworks: scoped styles, and debugging
        /^data-v-/,
        /^_ngcontent-/,
        /^_nghost-/,
        /^ng-reflect-/
    ])
});


function create(settings: Partial<AttributeSettings>): TransformCallback {
    const attributeNames: readonly string[] = (settings.attributeNames ?? DEFAULT_SETTINGS.attributeNames)
        .map((name: string) => name.toLowerCase());
    const attributePatterns: readonly RegExp[] = settings.attributePatterns ?? DEFAULT_SETTINGS.attributePatterns;

    return (_liveElement: Element, virtualElement: Element): void => {
        // Collected first: not to remove from the live collection iterated
        const removedAttributeNames: string[] = [ ...readProperty<NamedNodeMap>(virtualElement, "attributes") as NamedNodeMap ]
            .map((attribute: Attr) => attribute.name)
            .filter((name: string) => {
                const lowerCaseName: string = name.toLowerCase();

                return attributeNames.includes(lowerCaseName)
                    || attributePatterns.some((pattern: RegExp) => pattern.test(lowerCaseName));
            });

        for(const name of removedAttributeNames) {
            callMethod<void>(virtualElement, "removeAttribute", name);
        }
    };
}


/**
 * Remove attributes: by default instructions to the browser (e.g., 'nonce', 'style'), event handlers, and attributes of
 * frameworks; any by configuration (by name, or pattern).
 */
export default configurable<AttributeSettings>(create);
