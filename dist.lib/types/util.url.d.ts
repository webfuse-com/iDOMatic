/**
 * The URLs of image candidates, as browsers parse them.
 */
export declare function getSrcsetURLs(value: string): string[];
export declare function isDataURL(url: string): boolean;
/**
 * Rewrite the URLs of an element's attributes: of a single URL each, image candidates ('srcset'), or a list ('ping').
 */
export declare function rewriteURLAttributes(element: Element, rewrite: (url: string) => string): void;
