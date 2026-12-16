export interface CommentSettings {
}
export declare const DEFAULT_SETTINGS: Readonly<CommentSettings>;
/**
 * Remove comments (e.g., notes, conditional comments, or markers of frameworks such as '<!--$-->').
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<CommentSettings>;
export default _default;
