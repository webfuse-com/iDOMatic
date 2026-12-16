export interface WrapperSettings {
    tagNames: readonly string[];
}
export declare const DEFAULT_SETTINGS: Readonly<WrapperSettings>;
/**
 * Replace generic wrappers by the only element they wrap: of no meaning of their own, nor of a line break.
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<WrapperSettings>;
export default _default;
