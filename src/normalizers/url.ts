import { type TransformCallback } from "../types.js";
import { callMethod, readProperty } from "../util.dom.js";
import { configurable, hasTagName } from "./util.js";


// Of a single URL each, on whichever element they occur
const URL_ATTRIBUTE_NAMES: string[] = [ "action", "cite", "formaction", "href", "poster", "src", "xlink:href" ];
// Of a single URL, on objects only: elsewhere, of no URL (e.g., custom elements)
const OBJECT_TAG_NAME: string = "OBJECT";
const OBJECT_URL_ATTRIBUTE_NAME: string = "data";
const SRCSET_ATTRIBUTE_NAME: string = "srcset";
const PING_ATTRIBUTE_NAME: string = "ping";
// Hierarchical: relative references resolve against them alike
const RELATIVIZED_PROTOCOLS: string[] = [ "file:", "http:", "https:" ];

// By scheme, or protocol-relative ('//host/path')
const ABSOLUTE_URL_PATTERN: RegExp = /^\s*(?:[a-z][a-z\d+.-]*:|\/\/)/i;
// Image candidates' URLs: at the start, or after a comma (e.g., 'a.png 1x, b.png 2x')
const SRCSET_URL_PATTERN: RegExp = /(^|,)(\s*)([^\s,][^\s]*?)(?=,|\s|$)/g;
const WHITESPACE_PATTERN: RegExp = /(\s+)/;
// A first path segment read as a scheme (e.g., 'a:b.html'), or a path read as protocol-relative
const AMBIGUOUS_PATH_PATTERN: RegExp = /^(?:[^/?#]*:|\/\/)/;


// No settings as of yet: configurable as all normalizers
export interface UrlSettings {}


export const DEFAULT_SETTINGS: Readonly<UrlSettings> = Object.freeze({});


function getDirectory(pathname: string): string {
    return pathname.slice(0, pathname.lastIndexOf("/") + 1);
}

/**
 * The shortest reference to an absolute URL of the base's server: fragment, path within the base's directory, or path.
 * Others as they are (e.g., of another host, or 'mailto:').
 */
function relativize(value: string, base: URL): string {
    if(!ABSOLUTE_URL_PATTERN.test(value) || !URL.canParse(value.trim(), base.href)) return value;

    const url: URL = new URL(value.trim(), base.href);

    if(
        !RELATIVIZED_PROTOCOLS.includes(url.protocol)
        || (url.protocol !== base.protocol)
        || (url.host !== base.host)
        || url.username
        || url.password
    ) return value;

    // Within the document
    if((url.pathname === base.pathname) && (url.search === base.search) && url.hash) return url.hash;

    const directory: string = getDirectory(base.pathname);
    const path: string = url.pathname.startsWith(directory)
        ? (url.pathname.slice(directory.length) || "./")
        : url.pathname;

    // Kept absolute where no path alone resolves to it
    if(AMBIGUOUS_PATH_PATTERN.test(path)) return (path === url.pathname) ? value : `./${path}${url.search}${url.hash}`;

    return `${path}${url.search}${url.hash}`;
}

function relativizeSrcset(value: string, base: URL): string {
    return value.replace(SRCSET_URL_PATTERN, (_: string, separator: string, whitespace: string, url: string): string => {
        return `${separator}${whitespace}${relativize(url, base)}`;
    });
}

function relativizePing(value: string, base: URL): string {
    return value
        .split(WHITESPACE_PATTERN)
        .map((part: string) => part.trim() ? relativize(part, base) : part)
        .join("");
}

function create(_settings: Partial<UrlSettings>): TransformCallback {
    return (liveElement: Element, virtualElement: Element): void => {
        // Off the live DOM: resolved against its base (e.g., of a 'base' element, or a frame's parent)
        const baseUri: string | null = readProperty<string | null>(liveElement, "baseURI") ?? null;

        if(!baseUri || !URL.canParse(baseUri)) return;

        const base: URL = new URL(baseUri);
        const rewrites: [ string, (value: string, base: URL) => string ][] = [
            ...URL_ATTRIBUTE_NAMES.map((name: string): [ string, typeof relativize ] => [ name, relativize ]),
            ...(hasTagName(virtualElement, [ OBJECT_TAG_NAME ]) ? [ [ OBJECT_URL_ATTRIBUTE_NAME, relativize ] as [ string, typeof relativize ] ] : []),
            [ SRCSET_ATTRIBUTE_NAME, relativizeSrcset ],
            [ PING_ATTRIBUTE_NAME, relativizePing ]
        ];

        for(const [ attributeName, rewrite ] of rewrites) {
            const value: string | null = callMethod<string | null>(virtualElement, "getAttribute", attributeName);

            if(value === null) continue;

            const relativeValue: string = rewrite(value, base);

            if(relativeValue !== value) {
                callMethod<void>(virtualElement, "setAttribute", attributeName, relativeValue);
            }
        }
    };
}


/**
 * Make URLs of the document's own server relative: no scheme and host where a shorter reference resolves alike.
 */
export default configurable<UrlSettings>(create);