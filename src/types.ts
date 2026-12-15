export type TransformCallback = (liveElement: Element, virtualElement: Element) => Node | null | void;

// Runs with default settings as is
export type ConfigurableTransformCallback<S> = TransformCallback & {
    withSettings: (settings?: Partial<S>) => TransformCallback;
};

export interface TransformOptions {
    // Copy to transform instead of a fresh clone: the DOM itself to transform in place
    virtualDOM?: Document | Element;
    // Transform into same-origin frames
    crossFrame: boolean;
}