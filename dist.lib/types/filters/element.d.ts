export interface ElementSettings {
    tagNames: readonly string[];
    selectors: readonly string[];
    preservedScriptTypes: readonly string[];
    resourceLinkRelations: readonly string[];
}
export declare const DEFAULT_SETTINGS: Readonly<ElementSettings>;
/**
 * Remove elements: by default of no content to the reader (scripts, not of data on the content; styles, inert templates, and
 * links to resources), any by configuration (by tag, or selector).
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<ElementSettings>;
export default _default;
