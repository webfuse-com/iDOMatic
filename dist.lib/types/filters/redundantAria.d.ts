export interface RedundantAriaSettings {
}
export declare const DEFAULT_SETTINGS: Readonly<RedundantAriaSettings>;
/**
 * Remove ARIA stating what is stated already: default values, native states, or names repeating the text.
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<RedundantAriaSettings>;
export default _default;
