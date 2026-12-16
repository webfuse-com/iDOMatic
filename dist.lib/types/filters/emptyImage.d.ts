export interface EmptyImageSettings {
    labelAttributeNames: readonly string[];
    pixelSize: number;
}
export declare const DEFAULT_SETTINGS: Readonly<EmptyImageSettings>;
/**
 * Remove images saying nothing: of neither a source nor a label (e.g., '<img>', '<img class="…">'). A data URL, or a pixel,
 * as of no source.
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<EmptyImageSettings>;
export default _default;
