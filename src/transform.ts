import { type TransformCallback, type TransformOptions } from "./types.js";
import {
    callMethod,
    cloneWithShadow,
    DOCUMENT_NODE,
    ELEMENT_NODE,
    getCloneSource,
    getOwnerDocument,
    getShadowRoot,
    getTagName,
    getVirtualShadowRoot,
    readProperty,
    setLiveCounterpart
} from "./util.dom.js";


const FRAME_TAG_NAMES: string[] = [ "iframe", "frame" ];


/**
 * State of a walk: shared by all elements visited.
 */
interface Walk {
    // In order: each seeing the outcome of the previous ones
    callbacks: TransformCallback[];
    options: TransformOptions;
    // The virtual DOM the live DOM itself
    isInPlace: boolean;
    // The virtual DOM a clone of the live DOM: of known sources (otherwise one of one's own, paired by position)
    isCloned: boolean;
    // The root of the virtual DOM: of the tree walked
    virtualRoot: Element;
    // Visited once only: not to visit an element again where a replacement contains it (e.g., wrapped)
    visited: WeakSet<Element>;
    // Created by callbacks (e.g., an image for an SVG), with their descendants: replaced by another one, not visited
    // again (e.g., a copy wrapped anew)
    created: WeakSet<Element>;
}


/**
 * Whether two elements are of the same kind: by local name and namespace, not tag name (of a case by document, e.g., XHTML).
 */
function isSameKind(a: Element, b: Element): boolean {
    return (readProperty<string>(a, "localName") === readProperty<string>(b, "localName"))
        && (readProperty<string | null>(a, "namespaceURI") === readProperty<string | null>(b, "namespaceURI"));
}

/**
 * The live element at the same place as a virtual descendant: by the path of element children down to it.
 */
function getLiveElementByPath(liveElement: Element, virtualElement: Element, virtualDescendant: Element): Element | null {
    const path: number[] = [];

    for(let node: Element = virtualDescendant; node !== virtualElement;) {
        const parent: Element = readProperty<Element>(node, "parentElement") as Element;

        path.unshift([ ...readProperty<HTMLCollection>(parent, "children") as HTMLCollection ].indexOf(node));

        node = parent;
    }

    let liveNode: Element | null = liveElement;
    let virtualNode: Element = virtualElement;

    for(const index of path) {
        liveNode = (readProperty<HTMLCollection>(liveNode, "children") as HTMLCollection)[index] ?? null;
        virtualNode = (readProperty<HTMLCollection>(virtualNode, "children") as HTMLCollection)[index];

        if(!liveNode || !isSameKind(liveNode, virtualNode)) return null;
    }

    return liveNode;
}

/**
 * The live counterpart of a virtual element replacing another: for a new element (e.g., an image for an SVG), the live
 * element it replaces, which it stands for.
 */
function getLiveReplacement(liveElement: Element, virtualElement: Element, replacement: Element, walk: Walk): Element {
    if(isCreated(replacement, walk)) return liveElement;
    if(walk.isInPlace) return replacement;
    if(walk.isCloned) return getCloneSource(replacement) ?? liveElement;

    // Of a virtual DOM of one's own: at the same place
    return getLiveElementByPath(liveElement, virtualElement, replacement) ?? liveElement;
}

/**
 * Visit children, their outcomes applied: in place, the live DOM changes as the walk goes on.
 */
function transformChildren(liveElement: Element, virtualElement: Element, walk: Walk): void {
    for(const [ liveChild, virtualChild ] of getChildPairs(liveElement, virtualElement, walk)) {
        const childReplacement: Node | null | undefined = transformDOM(liveChild, virtualChild, walk);

        if(childReplacement === undefined) continue;

        childReplacement
            ? callMethod<void>(virtualChild, "replaceWith", childReplacement)
            : callMethod<void>(virtualChild, "remove");
    }
}

/**
 * Whether an element was created by a callback: of no source in a clone, otherwise not of the tree walked.
 */
function isCreated(element: Element, walk: Walk): boolean {
    return walk.isCloned
        ? !getCloneSource(element)
        : !callMethod<boolean>(walk.virtualRoot, "contains", element);
}

function transformDOM(liveElement: Element, virtualElement: Element, walk: Walk): Node | null | undefined {
    if(walk.visited.has(virtualElement)) return undefined;

    walk.visited.add(virtualElement);
    setLiveCounterpart(virtualElement, liveElement);

    const { callbacks, options, isInPlace } = walk;

    // Children first: of what the element is to its callbacks (e.g., left empty, or one child left)
    const tagName: string = getTagName(liveElement).toLowerCase();
    const frameDocument: Document | null = (options.crossFrame && FRAME_TAG_NAMES.includes(tagName))
        ? (liveElement as HTMLIFrameElement).contentDocument
        : null;

    if(frameDocument && readProperty<Element | null>(frameDocument, "documentElement")) {
        // A walk of its own: not to be visited again here
        if(isInPlace) {
            transformWith(frameDocument, callbacks, { ...options, virtualDOM: frameDocument });
        } else {
            const transformedFrameRoot: Node | null = transformWith(frameDocument, callbacks, { ...options, virtualDOM: undefined });

            if(transformedFrameRoot) {
                virtualElement.appendChild(transformedFrameRoot);
            }
        }
    } else {
        transformChildren(liveElement, virtualElement, walk);
    }

    for(const callback of callbacks) {
        const replacement: Node | null | void = callback(liveElement, virtualElement);

        // Children added by it (e.g., an image for an icon): visited before the next callback, which sees their outcome;
        // not those added to a created element, not to add anew without end
        if(!walk.created.has(virtualElement)) {
            transformChildren(liveElement, virtualElement, walk);
        }

        if((replacement === undefined) || (replacement === virtualElement)) continue;

        // Replaced by an element (e.g., a descendant unwrapped, or a new image): visited where it occurs, its replacement the element's
        if(replacement && (readProperty<number>(replacement, "nodeType") === ELEMENT_NODE)) {
            const isReplacementCreated: boolean = isCreated(replacement as Element, walk);

            // A created element replaced by another one: as is, not to create anew without end
            if(isReplacementCreated && walk.created.has(virtualElement)) return replacement;

            isReplacementCreated && walk.created.add(replacement as Element);

            const elementReplacement: Node | null | undefined = transformDOM(
                getLiveReplacement(liveElement, virtualElement, replacement as Element, walk),
                replacement as Element,
                walk
            );

            return (elementReplacement === undefined) ? replacement : elementReplacement;
        }

        // Replaced by another node (e.g., text), or removed: nothing left for the remaining callbacks
        return replacement;
    }

    return undefined;
}

/**
 * Children to visit, with their live counterparts: those of shadow roots first.
 */
function getChildPairs(liveElement: Element, virtualElement: Element, walk: Walk): [ Element, Element ][] {
    const pairs: [ Element, Element ][] = [];

    const pairChildren = (liveParent: Element | ShadowRoot | null, virtualParent: Element | ShadowRoot | null): void => {
        if(!virtualParent) return;

        let liveChild: Element | null | undefined = liveParent && readProperty<Element | null>(liveParent, "firstElementChild");

        for(
            let virtualChild: Element | null | undefined = readProperty<Element | null>(virtualParent, "firstElementChild");
            virtualChild;
            virtualChild = readProperty<Element | null>(virtualChild, "nextElementSibling")
        ) {
            // In place, or of a known source: whatever the structure
            const source: Element | null = walk.isInPlace ? virtualChild : (walk.isCloned ? getCloneSource(virtualChild) : null);

            if(source) {
                pairs.push([ source, virtualChild ]);

                continue;
            }

            // New (e.g., added by a callback): standing for itself
            if(walk.isCloned) {
                pairs.push([ virtualChild, virtualChild ]);

                continue;
            }

            // Of a virtual DOM of one's own: positional, stopping where the structure diverges
            if(!liveChild || !isSameKind(liveChild, virtualChild)) return;

            pairs.push([ liveChild, virtualChild ]);

            liveChild = readProperty<Element | null>(liveChild, "nextElementSibling");
        }
    };

    pairChildren(getShadowRoot(liveElement), getVirtualShadowRoot(virtualElement));
    pairChildren(liveElement, virtualElement);

    // Children of a created element, or new ones: created as well
    for(const [ , virtualChild ] of pairs) {
        if(walk.created.has(virtualElement) || (walk.isCloned && !getCloneSource(virtualChild))) {
            walk.created.add(virtualChild);
        }
    }

    return pairs;
}

export function transformWith(
    dom: Document | Element,
    callbacks: TransformCallback[],
    options: TransformOptions
): Node | null {
    const { virtualDOM } = options;

    const getRoot = (node: Document | Element): Element => {
        return (readProperty<number>(node, "nodeType") === DOCUMENT_NODE)
            ? readProperty<Element>(node, "documentElement") as Element
            : node as Element;
    };

    // The root as passed: for a document, its root element
    const liveRoot: Element = getRoot(dom);
    const virtualRoot: Element = virtualDOM
        ? getRoot(virtualDOM)
        : cloneWithShadow(
            liveRoot,
            // Of the DOM's own implementation: no global document need exist (e.g., jsdom)
            (readProperty<DOMImplementation>(getOwnerDocument(liveRoot), "implementation") as DOMImplementation).createHTMLDocument("")
        );
    const walk: Walk = {
        callbacks,
        options,
        isInPlace: (virtualRoot === liveRoot),
        isCloned: !virtualDOM,
        virtualRoot,
        visited: new WeakSet(),
        created: new WeakSet()
    };

    const replacement: Node | null | undefined = transformDOM(liveRoot, virtualRoot, walk);

    return (replacement === undefined) ? virtualRoot : replacement;
}