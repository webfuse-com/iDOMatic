import { type TransformCallback } from "../types.js";
export interface SvgToImgSettings {
    labelAttributeNames: readonly string[];
}
export declare const DEFAULT_SETTINGS: Readonly<SvgToImgSettings>;
/**
 * Replace an SVG by an image, its label as 'alt'.
 */
export declare function withSettings(settings?: Partial<SvgToImgSettings>): TransformCallback;
declare const _default: TransformCallback;
export default _default;
