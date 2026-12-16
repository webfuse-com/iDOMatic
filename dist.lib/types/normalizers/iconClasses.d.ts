export interface IconClassToImgSettings {
    iconClassPrefixes: readonly string[];
    iconGlyphs: boolean;
    labelAttributeNames: readonly string[];
}
export declare const DEFAULT_SETTINGS: Readonly<IconClassToImgSettings>;
/**
 * Give an icon font element an image, its label or icon name as 'alt'.
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<IconClassToImgSettings>;
export default _default;
