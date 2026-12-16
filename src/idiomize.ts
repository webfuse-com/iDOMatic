import { type TransformCallback, type TransformOptions } from "./types.js";
import { transformWith } from "./transform.js";


const DEFAULT_TRANFORM_OPTIONS: TransformOptions = {
    crossFrame: true
};


function composeCallbacks(callbacks: TransformCallback[]): TransformCallback {
    return (liveElement: Element, virtualElement: Element): Node | null | void => {
        for(const callback of callbacks) {
            const replacement: Node | null | void = callback(liveElement, virtualElement);

            // Replaced or removed: nothing left for the remaining transforms
            if(replacement !== undefined) return replacement;
        }
    };
}


export function idiomize(
    dom: Document | Element,
    callbacks: TransformCallback[] = [],
    options: Partial<TransformOptions> = {}
): Node | null {
    const effectiveOptions: TransformOptions = {
        ...DEFAULT_TRANFORM_OPTIONS,
        ...(options ?? {})
    };

    return transformWith(dom, callbacks, effectiveOptions);
}

/**
 * Apply the callbacks to a single element, for a traversal of one's own: neither descendants, nor shadow roots or frames.
 * The replacement is returned, not applied: a node to replace the virtual element by, null to remove it, undefined to keep it.
 * As 'idiomize' walks: children first, their outcomes applied right away; then the element; then children its callbacks
 * added (e.g., an image for an icon). A replacement element is to be visited where it occurs, unless visited already (e.g.,
 * a descendant unwrapped), its replacement the element's. In place by default: the live element as the virtual one.
 */
export function idiomizeElement(
    liveElement: Element,
    callbacks: TransformCallback[] = [],
    virtualElement: Element = liveElement
): Node | null | undefined {
    const replacement: Node | null | void = composeCallbacks(callbacks)(liveElement, virtualElement);

    return (replacement === undefined) ? undefined : replacement;
}
