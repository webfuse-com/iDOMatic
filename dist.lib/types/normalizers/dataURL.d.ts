export interface DataURLSettings {
    maxDataLength: number;
    placeholder: string;
}
export declare const DEFAULT_SETTINGS: Readonly<DataURLSettings>;
/**
 * Shorten data URLs to their media type (e.g., 'data:image/png;base64,…'): their data of no meaning, at a cost.
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<DataURLSettings>;
export default _default;
