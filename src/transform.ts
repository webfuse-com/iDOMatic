import { type TransformCallback, type TransformOptions } from "./types.js";
import {
    callMethod,
    cloneWithShadow,
    getShadowRoot,
    getTagName,
    getVirtualShadowRoot,
    readProperty
} from "./util.dom.js";


const FRAME_TAG_NAMES: string[] = [ "iframe", "frame" ];


function transformDOM(
    liveElement: Element,
    virtualElement: Element,
    callback: TransformCallback,
    isInPlace: boolean,
    // Applied once all elements are visited: in place, callbacks must not see the DOM change underneath them
    mutations: (() => void)[],
    options: TransformOptions
): Node | null | undefined {
    const replacement: Node | null | void = callback(liveElement, virtualElement);

    if(replacement !== undefined) return replacement;

    const tagName: string = getTagName(liveElement).toLowerCase();
    const frameDocument: Document | null = (options.crossFrame && FRAME_TAG_NAMES.includes(tagName))
        ? (liveElement as HTMLIFrameElement).contentDocument
        : null;

    if(frameDocument && readProperty<Element | null>(frameDocument, "documentElement")) {
        if(isInPlace) {
            transformWith(frameDocument, callback, { ...options, virtualDOM: frameDocument });
        } else {
            const transformedFrameRoot: Node | null = transformWith(frameDocument, callback, { ...options, virtualDOM: undefined });

            if(transformedFrameRoot) {
                mutations.push(() => virtualElement.appendChild(transformedFrameRoot));
            }
        }

        return undefined;
    }

    const pairs: [ Element, Element ][] = [];

    // Pairs are positional: stop where the virtual DOM structure diverges
    const pairChildren = (liveParent: Element | ShadowRoot | null, virtualParent: Element | ShadowRoot | null): void => {
        if(!liveParent || !virtualParent) return;

        let liveChild: Element | null | undefined = readProperty<Element | null>(liveParent, "firstElementChild");
        let virtualChild: Element | null | undefined = readProperty<Element | null>(virtualParent, "firstElementChild");

        while(liveChild && virtualChild && (getTagName(liveChild) === getTagName(virtualChild))) {
            pairs.push([ liveChild, virtualChild ]);

            liveChild = readProperty<Element | null>(liveChild, "nextElementSibling");
            virtualChild = readProperty<Element | null>(virtualChild, "nextElementSibling");
        }
    };

    pairChildren(getShadowRoot(liveElement), getVirtualShadowRoot(virtualElement));
    pairChildren(liveElement, virtualElement);

    for(const [ liveElement, virtualElement ] of pairs) {
        const replacement: Node | null | undefined = transformDOM(
            liveElement,
            virtualElement,
            callback,
            isInPlace,
            mutations,
            options
        );

        if(replacement === undefined) continue;

        mutations.push(replacement
            ? () => callMethod<void>(virtualElement, "replaceWith", replacement)
            : () => callMethod<void>(virtualElement, "remove"));
    }

    return undefined;
}

export function transformWith(
    dom: Document | Element,
    callback: TransformCallback,
    options: TransformOptions
): Node | null {
    const { virtualDOM } = options;

    const getRoot = (node: Document | Element): Element => {
        return (readProperty<number>(node, "nodeType") === Node.DOCUMENT_NODE)
            ? readProperty<Element>(node, "documentElement") as Element
            : node as Element;
    };

    // The root as passed: for a document, its root element
    const liveRoot: Element = getRoot(dom);
    const virtualRoot: Element = virtualDOM
        ? getRoot(virtualDOM)
        : cloneWithShadow(
            liveRoot,
            (readProperty<DOMImplementation>(document, "implementation") as DOMImplementation).createHTMLDocument("")
        );
    const isInPlace: boolean = (virtualRoot === liveRoot);
    const mutations: (() => void)[] = [];

    const replacement: Node | null | undefined = transformDOM(
        liveRoot,
        virtualRoot,
        callback,
        isInPlace,
        mutations,
        options
    );

    for(const mutate of mutations) {
        mutate();
    }

    return (replacement === undefined) ? virtualRoot : replacement;
}