import { type TransformCallback } from "../types.js";
import { configurable } from "../util.callback.js";
import { callMethod, readProperty } from "../util.dom.js";


// As collapsed by HTML: not any Unicode whitespace (e.g., no-break spaces)
const EMPTY_VALUE_PATTERN: RegExp = /^[ \t\n\f\r]*$/;
// Flags read by scripts (e.g., 'data-active=""'): of a meaning by presence
const DATA_ATTRIBUTE_PREFIX: string = "data-";


export interface EmptyAttributeSettings {
    // Of a meaning when empty: by presence, or by the empty value itself
    preservedAttributeNames: readonly string[];
    // Custom data attributes as preserved
    dataAttributes: boolean;
}


export const DEFAULT_SETTINGS: Readonly<EmptyAttributeSettings> = Object.freeze({
    preservedAttributeNames: Object.freeze([
        // Boolean: by presence
        "allowfullscreen", "async", "autofocus", "autoplay", "checked", "controls", "default", "defer", "disabled",
        "formnovalidate", "hidden", "inert", "ismap", "itemscope", "loop", "multiple", "muted", "nomodule", "novalidate",
        "open", "playsinline", "readonly", "required", "reversed", "selected",
        "shadowrootclonable", "shadowrootdelegatesfocus", "shadowrootserializable",
        // Enumerated: the empty value a state of its own (e.g., 'contenteditable=""' as editable)
        "contenteditable", "popover", "spellcheck", "translate",
        // The empty value itself (e.g., 'alt=""' as decorative, 'href=""' as a link, 'lang=""' as unknown)
        "alt", "download", "href", "lang", "srcdoc", "value"
    ]),
    dataAttributes: true
});


function create(settings: Partial<EmptyAttributeSettings>): TransformCallback {
    const preservedAttributeNames: readonly string[] = (settings.preservedAttributeNames ?? DEFAULT_SETTINGS.preservedAttributeNames)
        .map((name: string) => name.toLowerCase());
    const dataAttributes: boolean = settings.dataAttributes ?? DEFAULT_SETTINGS.dataAttributes;

    return (_liveElement: Element, virtualElement: Element): void => {
        // Collected first: not to remove from the live collection iterated
        const emptyAttributeNames: string[] = [ ...readProperty<NamedNodeMap>(virtualElement, "attributes") as NamedNodeMap ]
            .filter((attribute: Attr) => EMPTY_VALUE_PATTERN.test(attribute.value))
            .map((attribute: Attr) => attribute.name)
            .filter((name: string) => {
                const lowerCaseName: string = name.toLowerCase();

                return !preservedAttributeNames.includes(lowerCaseName)
                    && !(dataAttributes && lowerCaseName.startsWith(DATA_ATTRIBUTE_PREFIX));
            });

        for(const name of emptyAttributeNames) {
            callMethod<void>(virtualElement, "removeAttribute", name);
        }
    };
}


/**
 * Remove attributes without a value, where that is of no meaning (e.g., 'class=""'; not 'alt=""', nor 'checked').
 */
export default configurable<EmptyAttributeSettings>(create);