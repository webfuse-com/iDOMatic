import { callMethod, getTagName } from "./util.dom.js";

// Of a single URL each, on whichever element they occur
const URL_ATTRIBUTE_NAMES: string[] = [ "action", "cite", "formaction", "href", "poster", "src", "xlink:href" ];
// Of a single URL, on objects only: elsewhere, of no URL (e.g., custom elements)
const OBJECT_TAG_NAME: string = "OBJECT";
const OBJECT_URL_ATTRIBUTE_NAME: string = "data";
const SRCSET_ATTRIBUTE_NAME: string = "srcset";
const PING_ATTRIBUTE_NAME: string = "ping";
const SRCSET_SEPARATOR_PATTERN: RegExp = /^[\s,]*/;
const NON_WHITESPACE_PATTERN: RegExp = /^\S+/;
const TRAILING_COMMAS_PATTERN: RegExp = /,+$/;
const TOKEN_SEPARATOR_PATTERN: RegExp = /(\s+)/;


// A data URL: of its data in the URL itself (e.g., 'data:image/png;base64,…')
const DATA_URL_PATTERN: RegExp = /^\s*data:/i;


/**
 * Rewrite the URLs of image candidates, as browsers parse them: a URL up to whitespace (commas within, e.g., of data
 * URLs), its descriptors up to a comma outside parentheses.
 */
function rewriteSrcset(value: string, rewrite: (url: string) => string): string {
    let result: string = "";
    let index: number = 0;

    while(index < value.length) {
        const separator: string = SRCSET_SEPARATOR_PATTERN.exec(value.slice(index))?.[0] ?? "";

        result += separator;
        index += separator.length;

        if(index >= value.length) break;

        let url: string = NON_WHITESPACE_PATTERN.exec(value.slice(index))?.[0] ?? "";

        index += url.length;

        // Commas ending the URL: ending the candidate (of no descriptors)
        const trailingCommas: string = TRAILING_COMMAS_PATTERN.exec(url)?.[0] ?? "";

        url = url.slice(0, url.length - trailingCommas.length);
        result += rewrite(url) + trailingCommas;

        if(trailingCommas) continue;

        let depth: number = 0;
        let end: number = index;

        for(; end < value.length; end++) {
            const char: string = value[end];

            if(char === "(") depth++;
            if(char === ")") depth = Math.max(0, depth - 1);
            if((char === ",") && !depth) break;
        }

        result += value.slice(index, end);
        index = end;
    }

    return result;
}

function rewriteTokens(value: string, rewrite: (url: string) => string): string {
    return value
        .split(TOKEN_SEPARATOR_PATTERN)
        .map((part: string) => part.trim() ? rewrite(part) : part)
        .join("");
}

/**
 * The URLs of image candidates, as browsers parse them.
 */
export function getSrcsetURLs(value: string): string[] {
    const urls: string[] = [];

    rewriteSrcset(value, (url: string): string => {
        urls.push(url);

        return url;
    });

    return urls;
}

export function isDataURL(url: string): boolean {
    return DATA_URL_PATTERN.test(url);
}

/**
 * Rewrite the URLs of an element's attributes: of a single URL each, image candidates ('srcset'), or a list ('ping').
 */
export function rewriteURLAttributes(element: Element, rewrite: (url: string) => string): void {
    const rewrites: [ string, (value: string, rewrite: (url: string) => string) => string ][] = [
        ...URL_ATTRIBUTE_NAMES
            .concat((getTagName(element).toUpperCase() === OBJECT_TAG_NAME) ? [ OBJECT_URL_ATTRIBUTE_NAME ] : [])
            .map((name: string): [ string, (value: string, rewrite: (url: string) => string) => string ] => [
                name,
                (value: string, rewrite: (url: string) => string): string => rewrite(value)
            ]),
        [ SRCSET_ATTRIBUTE_NAME, rewriteSrcset ],
        [ PING_ATTRIBUTE_NAME, rewriteTokens ]
    ];

    for(const [ attributeName, rewriteValue ] of rewrites) {
        const value: string | null = callMethod<string | null>(element, "getAttribute", attributeName);

        if(value === null) continue;

        const rewrittenValue: string = rewriteValue(value, rewrite);

        if(rewrittenValue !== value) {
            callMethod<void>(element, "setAttribute", attributeName, rewrittenValue);
        }
    }
}
