import { type TransformCallback } from "../types.js";
import { configurable } from "../util.callback.js";
import { callMethod, getTagName, readProperty } from "../util.dom.js";


const HTML_NAMESPACE: string = "http://www.w3.org/1999/xhtml";
const GLOBAL_KEY: string = "*";
const TOKEN_SEPARATOR_PATTERN: RegExp = /[ \t\n\f\r]+/;
const JAVASCRIPT_TYPES: string[] = [
    "application/ecmascript", "application/javascript", "application/x-ecmascript", "application/x-javascript",
    "text/ecmascript", "text/javascript", "text/jscript", "text/x-ecmascript", "text/x-javascript"
];

/**
 * A default: the values of the same meaning as the attribute's absence, where the condition (if any) holds.
 */
interface Default {
    values: string[];
    applies?: (element: Element) => boolean;
}

// Not inherited only: an explicit value of an inherited attribute overrides its parent's (e.g., 'translate="yes"')
const DEFAULTS: Record<string, Record<string, Default>> = {
    [GLOBAL_KEY]: {
        contenteditable: { values: [ "inherit" ] },
        draggable: { values: [ "auto" ] }
    },
    A: {
        target: { values: [ "_self" ] }
    },
    AREA: {
        shape: { values: [ "rect" ] },
        target: { values: [ "_self" ] }
    },
    BASE: {
        target: { values: [ "_self" ] }
    },
    BUTTON: {
        type: { values: [ "submit" ] }
    },
    CANVAS: {
        height: { values: [ "150" ] },
        width: { values: [ "300" ] }
    },
    COL: {
        span: { values: [ "1" ] }
    },
    COLGROUP: {
        span: { values: [ "1" ] }
    },
    FORM: {
        autocomplete: { values: [ "on" ] },
        enctype: { values: [ "application/x-www-form-urlencoded" ] },
        method: { values: [ "get" ] },
        target: { values: [ "_self" ] }
    },
    IFRAME: {
        loading: { values: [ "eager" ] }
    },
    IMG: {
        decoding: { values: [ "auto" ] },
        fetchpriority: { values: [ "auto" ] },
        loading: { values: [ "eager" ] }
    },
    INPUT: {
        type: { values: [ "text" ] }
    },
    LINK: {
        media: { values: [ "all" ] },
        // Of style sheets only: otherwise a hint of the resource's type
        type: { values: [ "text/css" ], applies: (element: Element) => hasToken(element, "rel", "stylesheet") }
    },
    METER: {
        max: { values: [ "1" ] },
        min: { values: [ "0" ] }
    },
    OL: {
        // Reversed: counting down from the number of items instead
        start: { values: [ "1" ], applies: (element: Element) => !hasAttribute(element, "reversed") },
        type: { values: [ "1" ] }
    },
    PROGRESS: {
        max: { values: [ "1" ] }
    },
    SCRIPT: {
        type: { values: JAVASCRIPT_TYPES }
    },
    SELECT: {
        // Multiple: four by default instead
        size: { values: [ "1" ], applies: (element: Element) => !hasAttribute(element, "multiple") }
    },
    STYLE: {
        media: { values: [ "all" ] },
        type: { values: [ "text/css" ] }
    },
    TD: {
        colspan: { values: [ "1" ] },
        rowspan: { values: [ "1" ] }
    },
    TEXTAREA: {
        cols: { values: [ "20" ] },
        rows: { values: [ "2" ] },
        wrap: { values: [ "soft" ] }
    },
    TH: {
        colspan: { values: [ "1" ] },
        rowspan: { values: [ "1" ] },
        scope: { values: [ "auto" ] }
    },
    TRACK: {
        kind: { values: [ "subtitles" ] }
    }
};


// No settings as of yet: configurable as all callbacks
export interface DefaultAttributeSettings {}


export const DEFAULT_SETTINGS: Readonly<DefaultAttributeSettings> = Object.freeze({});


function hasAttribute(element: Element, attributeName: string): boolean {
    return callMethod<boolean>(element, "hasAttribute", attributeName);
}

function hasToken(element: Element, attributeName: string, token: string): boolean {
    return (callMethod<string | null>(element, "getAttribute", attributeName) ?? "")
        .toLowerCase()
        .split(TOKEN_SEPARATOR_PATTERN)
        .includes(token);
}

function create(_settings: Partial<DefaultAttributeSettings>): TransformCallback {
    return (_liveElement: Element, virtualElement: Element): void => {
        // HTML only: defaults of other elements (e.g., SVG) not mapped here
        if(readProperty<string | null>(virtualElement, "namespaceURI") !== HTML_NAMESPACE) return;

        const defaults: Record<string, Default> = {
            ...DEFAULTS[GLOBAL_KEY],
            ...(DEFAULTS[getTagName(virtualElement).toUpperCase()] ?? {})
        };

        for(const [ attributeName, { values, applies } ] of Object.entries(defaults)) {
            const value: string | null = callMethod<string | null>(virtualElement, "getAttribute", attributeName);

            // As keywords and numbers are compared: ASCII case-insensitively, without surrounding whitespace
            if((value === null) || !values.includes(value.trim().toLowerCase())) continue;
            if(applies && !applies(virtualElement)) continue;

            callMethod<void>(virtualElement, "removeAttribute", attributeName);
        }
    };
}


/**
 * Remove attributes of their default value: of the same meaning as without (e.g., 'type="text"' of an input).
 */
export default configurable<DefaultAttributeSettings>(create);