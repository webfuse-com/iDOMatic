export interface TextLabelAttributeSettings {
    labelAttributeNames: readonly string[];
    rawTextTagNames: readonly string[];
}
export declare const DEFAULT_SETTINGS: Readonly<TextLabelAttributeSettings>;
/**
 * Turn text-label attributes into content: text of an element without any, or 'alt' of an image without one.
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<TextLabelAttributeSettings>;
export default _default;
