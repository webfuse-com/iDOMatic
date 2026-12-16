export interface IconClassSettings {
    iconClassPrefixes: readonly string[];
    iconGlyphs: boolean;
    labelAttributeNames: readonly string[];
    rawTextTagNames: readonly string[];
}
export declare const DEFAULT_SETTINGS: Readonly<IconClassSettings>;
/**
 * Give an icon font element an image, its label or icon name as 'alt'.
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<IconClassSettings>;
export default _default;
