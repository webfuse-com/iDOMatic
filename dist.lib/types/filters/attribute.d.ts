export interface AttributeSettings {
    attributeNames: readonly string[];
    attributePatterns: readonly RegExp[];
}
export declare const DEFAULT_SETTINGS: Readonly<AttributeSettings>;
/**
 * Remove attributes: by default instructions to the browser (e.g., 'nonce', 'style'), event handlers, and attributes of
 * frameworks; any by configuration (by name, or pattern).
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<AttributeSettings>;
export default _default;
