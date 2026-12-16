export interface EmptyAttributeSettings {
    preservedAttributeNames: readonly string[];
    dataAttributes: boolean;
}
export declare const DEFAULT_SETTINGS: Readonly<EmptyAttributeSettings>;
/**
 * Remove attributes without a value, where that is of no meaning (e.g., 'class=""'; not 'alt=""', nor 'checked').
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<EmptyAttributeSettings>;
export default _default;
