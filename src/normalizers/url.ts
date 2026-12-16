import { type TransformCallback } from "../types.js";
import { readProperty } from "../util.dom.js";
import { rewriteURLAttributes } from "../util.url.js";
import { configurable } from "./util.js";


// Hierarchical: relative references resolve against them alike
const RELATIVIZED_PROTOCOLS: string[] = [ "file:", "http:", "https:" ];

// By scheme, or protocol-relative ('//host/path')
const ABSOLUTE_URL_PATTERN: RegExp = /^\s*(?:[a-z][a-z\d+.-]*:|\/\/)/i;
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

function create(_settings: Partial<UrlSettings>): TransformCallback {
    return (liveElement: Element, virtualElement: Element): void => {
        // Off the live DOM: resolved against its base (e.g., of a 'base' element, or a frame's parent)
        const baseUri: string | null = readProperty<string | null>(liveElement, "baseURI") ?? null;

        if(!baseUri || !URL.canParse(baseUri)) return;

        const base: URL = new URL(baseUri);

        rewriteURLAttributes(virtualElement, (url: string): string => relativize(url, base));
    };
}


/**
 * Make URLs of the document's own server relative: no scheme and host where a shorter reference resolves alike.
 */
export default configurable<UrlSettings>(create);
