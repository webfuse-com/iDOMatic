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

    return transformWith(dom, composeCallbacks(callbacks), effectiveOptions);
}

/**
 * Apply the callbacks to a single element, for a traversal of one's own: neither descendants, nor shadow roots or frames.
 * The replacement is returned, not applied (to not disturb the traversal): a node to replace the virtual element by,
 * null to remove it, undefined to keep it. Where the node is a descendant of the element (e.g., unwrapped), the traversal
 * is to continue in it, its replacement the element's. In place by default: the live element as the virtual one.
 */
export function idiomizeElement(
    liveElement: Element,
    callbacks: TransformCallback[] = [],
    virtualElement: Element = liveElement
): Node | null | undefined {
    const replacement: Node | null | void = composeCallbacks(callbacks)(liveElement, virtualElement);

    return (replacement === undefined) ? undefined : replacement;
}