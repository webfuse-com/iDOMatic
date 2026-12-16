import { type TransformCallback, type TransformOptions } from "./types.js";
export declare function idiomize(dom: Document | Element, callbacks?: TransformCallback[], options?: Partial<TransformOptions>): Node | null;
/**
 * Apply the callbacks to a single element, for a traversal of one's own: neither descendants, nor shadow roots or frames.
 * The replacement is returned, not applied: a node to replace the virtual element by, null to remove it, undefined to keep it.
 * As 'idiomize' walks: children first, their outcomes applied right away; then the element; then children its callbacks
 * added (e.g., an image for an icon). A replacement element is to be visited where it occurs, unless visited already (e.g.,
 * a descendant unwrapped), its replacement the element's. In place by default: the live element as the virtual one.
 */
export declare function idiomizeElement(liveElement: Element, callbacks?: TransformCallback[], virtualElement?: Element): Node | null | undefined;
