export interface SvgToImgSettings {
    labelAttributeNames: readonly string[];
}
export declare const DEFAULT_SETTINGS: Readonly<SvgToImgSettings>;
/**
 * Replace an SVG by an image, its label as 'alt'.
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<SvgToImgSettings>;
export default _default;
