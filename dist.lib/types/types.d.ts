export type TransformCallback = (liveElement: Element, virtualElement: Element) => Node | null | void;
export type ConfigurableTransformCallback<S> = TransformCallback & {
    withSettings: (settings?: Partial<S>) => TransformCallback;
};
export interface TransformOptions {
    virtualDOM?: Document | Element;
    crossFrame: boolean;
}
