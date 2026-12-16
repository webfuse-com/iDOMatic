export interface EmptyNodeSettings {
    preservedTagNames: readonly string[];
}
export declare const DEFAULT_SETTINGS: Readonly<EmptyNodeSettings>;
/**
 * Remove nodes without content: empty text, and elements without attributes or anything but whitespace and such elements.
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<EmptyNodeSettings>;
export default _default;
