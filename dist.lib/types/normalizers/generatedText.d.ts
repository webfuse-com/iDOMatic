export interface GeneratedTextSettings {
    altText: boolean;
    rawTextTagNames: readonly string[];
}
export declare const DEFAULT_SETTINGS: Readonly<GeneratedTextSettings>;
/**
 * Turn text generated before or after an element into its content.
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<GeneratedTextSettings>;
export default _default;
