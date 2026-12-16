export interface NonContentSettings {
    tagNames: readonly string[];
    preservedScriptTypes: readonly string[];
    resourceLinkRelations: readonly string[];
}
export declare const DEFAULT_SETTINGS: Readonly<NonContentSettings>;
/**
 * Remove elements of no content to the reader: scripts (not of data on the content), styles, inert templates, and links to resources.
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<NonContentSettings>;
export default _default;
