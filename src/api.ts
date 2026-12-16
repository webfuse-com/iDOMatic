export * from "./types.js";

export * as filters from "./filters/index.js";
export * as normalizers from "./normalizers/index.js";

// Before the page attaches shadow roots or adds listeners: for transforms to read them
export { exposeClosedShadowRoots, exposeEventListeners } from "./util.dom.js";


import { type TransformCallback, type TransformOptions } from "./types.js";
import { transformWith } from "./transform.js";


const DEFAULT_TRANFORM_OPTIONS: TransformOptions = {
    crossFrame: true
};


export function idiomize(
    dom: Document | Element,
    callbacks: TransformCallback[] = [],
    options: Partial<TransformOptions> = {}
): Node | null {
    const effectiveOptions: TransformOptions = {
        ...DEFAULT_TRANFORM_OPTIONS,
        ...(options ?? {})
    };

    return transformWith(dom, (liveElement: Element, virtualElement: Element): Node | null | void => {
        for(const callback of callbacks) {
            const replacement: Node | null | void = callback(liveElement, virtualElement);

            // Replaced or removed: nothing left for the remaining transforms
            if(replacement !== undefined) return replacement;
        }
    }, effectiveOptions);
}