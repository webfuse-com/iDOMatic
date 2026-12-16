export interface FormStateSettings {
    excludedInputTypes: readonly string[];
}
export declare const DEFAULT_SETTINGS: Readonly<FormStateSettings>;
/**
 * Make the current state of form controls their attributes (e.g., typed values, checked boxes, selected options).
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<FormStateSettings>;
export default _default;
