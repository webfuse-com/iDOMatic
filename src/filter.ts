import { type FilterCallback, type FilterOptions, type Filters } from "./types.js";
import {
    callMethod,
    cloneWithShadow,
    getShadowRoot,
    getTagName,
    getVirtualShadowRoot,
    readProperty
} from "./util.dom.js";
import whitespace from "./filters/whitespace.js";


const DEFAULT_FILTERS: Filters = {
    whitespace: true
};
const DEFAULT_FILTER_OPTIONS: FilterOptions = {
    crossFrame: true
};
const FRAME_TAG_NAMES: string[] = [ "iframe", "frame" ];

const FILTERS: Record<keyof Filters, FilterCallback> = {
    whitespace
};


function filterDOM(
    liveElement: Element,
    virtualElement: Element,
    callback: FilterCallback,
    isInPlace: boolean,
    // Applied once all elements are visited: in place, callbacks must not see the DOM change underneath them
    mutations: (() => void)[],
    options: FilterOptions
): Node | null | undefined {
    const replacement: Node | null | void = callback(liveElement, virtualElement);

    if(replacement !== undefined) return replacement;

    const tagName: string = getTagName(liveElement).toLowerCase();
    const frameDocument: Document | null = (options.crossFrame && FRAME_TAG_NAMES.includes(tagName))
        ? (liveElement as HTMLIFrameElement).contentDocument
        : null;

    if(frameDocument && readProperty<Element | null>(frameDocument, "documentElement")) {
        if(isInPlace) {
            filterWith(frameDocument, callback, { ...options, virtualDOM: frameDocument });
        } else {
            const filteredFrameRoot: Node | null = filterWith(frameDocument, callback, { ...options, virtualDOM: undefined });

            if(filteredFrameRoot) {
                mutations.push(() => virtualElement.appendChild(filteredFrameRoot));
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
        const replacement: Node | null | undefined = filterDOM(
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

function filterWith(
    dom: Document | Element,
    callback: FilterCallback,
    options: FilterOptions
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

    const replacement: Node | null | undefined = filterDOM(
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


export function filter(
    dom: Document | Element,
    filters: Partial<Filters> = {},
    options: Partial<FilterOptions> = {}
): Node | null {
    const effectiveFilters: Filters = {
        ...DEFAULT_FILTERS,
        ...(filters ?? {})
    };
    const effectiveOptions: FilterOptions = {
        ...DEFAULT_FILTER_OPTIONS,
        ...(options ?? {})
    };

    const callbacks: FilterCallback[] = (Object.keys(FILTERS) as (keyof Filters)[])
        .filter((name: keyof Filters) => effectiveFilters[name])
        .map((name: keyof Filters) => FILTERS[name]);

    return filterWith(dom, (liveElement: Element, virtualElement: Element): Node | null | void => {
        for(const callback of callbacks) {
            const replacement: Node | null | void = callback(liveElement, virtualElement);

            // Replaced or removed: nothing left for the remaining filters
            if(replacement !== undefined) return replacement;
        }
    }, effectiveOptions);
}