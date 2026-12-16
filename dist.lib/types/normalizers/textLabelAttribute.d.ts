export interface TextLabelAttributesSettings {
    labelAttributeNames: readonly string[];
}
export declare const DEFAULT_SETTINGS: Readonly<TextLabelAttributesSettings>;
/**
 * Turn text-label attributes into content: text of an element without any, or 'alt' of an image without one.
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<TextLabelAttributesSettings>;
export default _default;
