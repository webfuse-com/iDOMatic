export type TransformCallback = (liveElement: Element, virtualElement: Element) => Node | null | void;

export interface TransformOptions {
    // Copy to transform instead of a fresh clone: the DOM itself to transform in place
    virtualDOM?: Document | Element;
    // Transform into same-origin frames
    crossFrame: boolean;
}