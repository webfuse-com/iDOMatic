export interface EmptyImageSettings {
    labelAttributeNames: readonly string[];
}
export declare const DEFAULT_SETTINGS: Readonly<EmptyImageSettings>;
/**
 * Remove images saying nothing: of neither a source nor a label (e.g., '<img>', '<img class="…">').
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<EmptyImageSettings>;
export default _default;
