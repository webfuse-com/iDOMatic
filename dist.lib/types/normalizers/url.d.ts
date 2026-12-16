export interface UrlSettings {
}
export declare const DEFAULT_SETTINGS: Readonly<UrlSettings>;
/**
 * Make URLs of the document's own server relative: no scheme and host where a shorter reference resolves alike.
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<UrlSettings>;
export default _default;
