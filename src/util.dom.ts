const REGISTRY_KEY: symbol = Symbol.for("IxDOM.registry");

// Only forms and documents expose named items that shadow their DOM members (e.g., <input name="matches">)
const SHADOWING_TAGS: string[] = [ "[object HTMLFormElement]", "[object HTMLDocument]", "[object Document]", "[object XMLDocument]" ];

const hasOwnProperty: (this: object, property: string) => boolean = Object.prototype.hasOwnProperty;
const toStringTag: (this: unknown) => string = Object.prototype.toString;
// By prototype: of the realm of the node read (e.g., a frame, or a DOM implementation such as jsdom)
const nativeDescriptors: WeakMap<object, Map<string, PropertyDescriptor | null>> = new WeakMap();
const clonedShadowRoots: WeakMap<Element, ShadowRoot> = new WeakMap();
// Of each clone, the element cloned: its live counterpart
const cloneSources: WeakMap<Element, Element> = new WeakMap();
// Of each virtual element visited, the live element it stands for (e.g., an image the SVG it replaces)
const liveCounterparts: WeakMap<Element, Element> = new WeakMap();

// As defined by the DOM: not to depend on a realm's 'Node'
export const ELEMENT_NODE: number = 1;
export const TEXT_NODE: number = 3;
export const DOCUMENT_NODE: number = 9;

/**
 * State shared by all instances of the library within a realm, and readable across same-origin realms.
 */
export interface Registry {
    closedShadowRoots: WeakMap<Element, ShadowRoot>;
    isExposingClosedShadowRoots: boolean;
    eventListeners: WeakMap<EventTarget, EventListeners>;
    isExposingEventListeners: boolean;
}

/**
 * Listeners of a target, as the DOM tells them apart: by type, listener, and capture (added once, removed once). Of each,
 * the marker unrecording it once it fired, where added 'once' (none otherwise).
 */
export type EventListeners = Map<string, Map<EventListenerOrEventListenerObject, Map<boolean, EventListener | null>>>;

export const registry: Registry = ((globalThis as any)[REGISTRY_KEY] ??= {
    closedShadowRoots: new WeakMap(),
    isExposingClosedShadowRoots: false,
    eventListeners: new WeakMap(),
    isExposingEventListeners: false
});

const openOrClosedShadowRoot: ((element: Element) => ShadowRoot | null) | undefined =
    (globalThis as any).chrome?.dom?.openOrClosedShadowRoot;


function getNativeDescriptor(node: Node, property: string): PropertyDescriptor | null {
    if(!SHADOWING_TAGS.includes(toStringTag.call(node))) return null;

    // Off the node's own prototypes: no globals of this realm, which need not be the node's (nor exist)
    const prototype: object | null = Object.getPrototypeOf(node);

    if(!prototype) return null;

    let descriptors: Map<string, PropertyDescriptor | null> | undefined = nativeDescriptors.get(prototype);

    if(!descriptors) {
        descriptors = new Map();

        nativeDescriptors.set(prototype, descriptors);
    }

    let descriptor: PropertyDescriptor | null | undefined = descriptors.get(property);

    if(descriptor === undefined) {
        descriptor = null;

        for(let current: object | null = prototype; current && !descriptor; current = Object.getPrototypeOf(current)) {
            descriptor = Object.getOwnPropertyDescriptor(current, property) ?? null;
        }

        descriptors.set(property, descriptor);
    }

    return descriptor;
}


/**
 * Read a property as defined by the DOM, even where a form control or named item shadows it.
 */
export function readProperty<T>(node: Node, property: string): T | undefined {
    // DOM members live on prototypes: an own property is either a named item shadowing one, or an expando
    if(!hasOwnProperty.call(node, property)) return (node as any)[property];

    const descriptor: PropertyDescriptor | null = getNativeDescriptor(node, property);

    if(!descriptor) return (node as any)[property];

    return (descriptor.get ? descriptor.get.call(node) : descriptor.value) as T | undefined;
}

/**
 * Call a method as defined by the DOM, even where a form control or named item shadows it.
 */
export function callMethod<T>(node: Node, method: string, ...args: unknown[]): T {
    if(!hasOwnProperty.call(node, method)) return (node as any)[method](...args);

    const descriptor: PropertyDescriptor | null = getNativeDescriptor(node, method);

    return (descriptor?.value ?? (node as any)[method]).apply(node, args);
}

export function getTagName(element: Element): string {
    return readProperty<string>(element, "tagName") as string;
}

export function getOwnerDocument(node: Node): Document {
    return readProperty<Document>(node, "ownerDocument") as Document;
}

/**
 * Style computed by the element's own window, or this realm's where its document has none (e.g., one created by 'createHTMLDocument').
 * None only outside a browser, where neither exists (e.g., Node, with a jsdom document without a window).
 */
export function getComputedStyleOf(element: Element, pseudoElement?: string): CSSStyleDeclaration | null {
    const view: Pick<Window, "getComputedStyle"> | null = getOwnerDocument(element)?.defaultView
        ?? ((typeof (globalThis as any).getComputedStyle === "function") ? globalThis as unknown as Window : null);

    return view ? view.getComputedStyle(element, pseudoElement) : null;
}

function getRegistry(node: Node): Registry {
    // Of the node's realm (e.g., within a frame): recorded by the instance exposing them there
    return ((getOwnerDocument(node)?.defaultView as any)?.[REGISTRY_KEY] as Registry | undefined) ?? registry;
}

/**
 * Record closed shadow roots attached from now on, so they can be traversed.
 * To be called before the page attaches them (e.g., at document start).
 */
export function exposeClosedShadowRoots(): void {
    if(registry.isExposingClosedShadowRoots) return;

    registry.isExposingClosedShadowRoots = true;

    Element.prototype.attachShadow = new Proxy(Element.prototype.attachShadow, {
        apply(target: Element["attachShadow"], thisArg: Element, args: [ ShadowRootInit ]): ShadowRoot {
            const shadowRoot: ShadowRoot = Reflect.apply(target, thisArg, args);

            if(shadowRoot.mode === "closed") {
                registry.closedShadowRoots.set(thisArg, shadowRoot);
            }

            return shadowRoot;
        }
    });
}

function getCapture(options: boolean | EventListenerOptions | undefined): boolean {
    return (typeof options === "boolean") ? options : !!options?.capture;
}

function getCaptures(
    target: EventTarget,
    type: string,
    listener: EventListenerOrEventListenerObject
): Map<boolean, EventListener | null> | undefined {
    return registry.eventListeners.get(target)?.get(type)?.get(listener);
}

function recordListener(
    target: EventTarget,
    type: string,
    listener: EventListenerOrEventListenerObject,
    capture: boolean,
    marker: EventListener | null
): void {
    let listeners: EventListeners | undefined = registry.eventListeners.get(target);

    if(!listeners) {
        listeners = new Map();

        registry.eventListeners.set(target, listeners);
    }

    let typeListeners: Map<EventListenerOrEventListenerObject, Map<boolean, EventListener | null>> | undefined = listeners.get(type);

    if(!typeListeners) {
        typeListeners = new Map();

        listeners.set(type, typeListeners);
    }

    typeListeners.set(listener, (typeListeners.get(listener) ?? new Map()).set(capture, marker));
}

function unrecordListener(target: EventTarget, type: string, listener: EventListenerOrEventListenerObject, capture: boolean): void {
    const typeListeners: Map<EventListenerOrEventListenerObject, Map<boolean, EventListener | null>> | undefined =
        registry.eventListeners.get(target)?.get(type);
    const captures: Map<boolean, EventListener | null> | undefined = typeListeners?.get(listener);

    if(!captures) return;

    captures.delete(capture);

    if(!captures.size) {
        typeListeners?.delete(listener);
    }

    if(!typeListeners?.size) {
        registry.eventListeners.get(target)?.delete(type);
    }
}

/**
 * Record event listeners added and removed from now on, so they can be read.
 * To be called before the page adds them (e.g., at document start). A 'once' listener is unrecorded once it fired, by a
 * marker of its own run right after it: not where the listener stops immediate propagation.
 */
export function exposeEventListeners(): void {
    if(registry.isExposingEventListeners) return;

    registry.isExposingEventListeners = true;

    const addEventListener: EventTarget["addEventListener"] = EventTarget.prototype.addEventListener;
    const removeEventListener: EventTarget["removeEventListener"] = EventTarget.prototype.removeEventListener;

    EventTarget.prototype.addEventListener = new Proxy(addEventListener, {
        apply(target: EventTarget["addEventListener"], thisArg: EventTarget, args: Parameters<EventTarget["addEventListener"]>): void {
            const [ type, listener, options ] = args;
            const capture: boolean = getCapture(options);
            // Added already: ignored by the DOM, as by the record (no marker added anew)
            const isAdded: boolean = !!listener && !!getCaptures(thisArg, type, listener)?.has(capture);

            Reflect.apply(target, thisArg, args);

            const signal: AbortSignal | undefined = (typeof options === "object") ? options?.signal : undefined;

            // Not added: without a listener, of a signal aborted already, or added already
            if(!listener || signal?.aborted || isAdded) return;

            // Run right after it, where it runs: in the same phase, on the same target, added after it
            const marker: EventListener | null = ((typeof options === "object") && options?.once)
                ? () => unrecordListener(thisArg, type, listener, capture)
                : null;

            recordListener(thisArg, type, listener, capture, marker);

            // By the original methods: not to record listeners of the library itself
            marker && Reflect.apply(addEventListener, thisArg, [ type, marker, { capture, once: true, signal } ]);
            signal && Reflect.apply(addEventListener, signal, [
                "abort",
                () => unrecordListener(thisArg, type, listener, capture),
                { once: true }
            ]);
        }
    });

    EventTarget.prototype.removeEventListener = new Proxy(removeEventListener, {
        apply(target: EventTarget["removeEventListener"], thisArg: EventTarget, args: Parameters<EventTarget["removeEventListener"]>): void {
            Reflect.apply(target, thisArg, args);

            const [ type, listener, options ] = args;

            if(!listener) return;

            const capture: boolean = getCapture(options);
            const marker: EventListener | null | undefined = getCaptures(thisArg, type, listener)?.get(capture);

            unrecordListener(thisArg, type, listener, capture);

            // Its marker along with it: not to unrecord the listener once added anew
            marker && Reflect.apply(removeEventListener, thisArg, [ type, marker, capture ]);
        }
    });
}

export function getEventTypes(element: Element): Set<string> {
    // Of the types with any listener left
    return new Set(getRegistry(element).eventListeners.get(element)?.keys() ?? []);
}

export function getShadowRoot(element: Element): ShadowRoot | null {
    return readProperty<ShadowRoot | null>(element, "shadowRoot")
        ?? getRegistry(element).closedShadowRoots.get(element)
        ?? (element as any).openOrClosedShadowRoot
        ?? openOrClosedShadowRoot?.(element)
        ?? null;
}

/**
 * The element a clone was cloned from: none for elements not cloned (e.g., created by a callback).
 */
export function getCloneSource(clone: Element): Element | null {
    return cloneSources.get(clone) ?? null;
}

export function setLiveCounterpart(virtualElement: Element, liveElement: Element): void {
    liveCounterparts.set(virtualElement, liveElement);
}

/**
 * The live element a virtual one stands for, as visited (or cloned): none where unknown (e.g., not visited yet, nor cloned).
 */
export function getLiveCounterpart(virtualElement: Element): Element | null {
    return liveCounterparts.get(virtualElement) ?? cloneSources.get(virtualElement) ?? null;
}

export function getVirtualShadowRoot(virtualElement: Element): ShadowRoot | null {
    return getShadowRoot(virtualElement) ?? clonedShadowRoots.get(virtualElement) ?? null;
}

/**
 * Clone a shadow host by itself. Importing it would copy a clonable shadow root along with it, which is
 * neither serializable nor to be replaced by one that is.
 */
function cloneHost(node: Element, targetDocument: Document): Element {
    try {
        const clone: Element = targetDocument.createElementNS(node.namespaceURI, node.localName);

        // As nodes: attribute names off the parser need not be valid to set by name (e.g., @click)
        for(const attribute of node.attributes) {
            clone.setAttributeNode(targetDocument.importNode(attribute, true));
        }

        return clone;
    } catch {
        return targetDocument.importNode(node, false);
    }
}

export function cloneWithShadow(node: Element, targetDocument: Document): Element {
    const shadow: ShadowRoot | null = getShadowRoot(node);
    const clone: Element = shadow ? cloneHost(node, targetDocument) : targetDocument.importNode(node, false);

    cloneSources.set(clone, node);

    if(shadow) {
        let clonedShadow: ShadowRoot | null = null;

        try {
            clonedShadow = clone.attachShadow({
                mode: shadow.mode,
                serializable: true
            });
        } catch {
            // Copied along with the host after all
            clonedShadow = getShadowRoot(clone);

            clonedShadow?.replaceChildren();
        }

        if(clonedShadow) {
            clonedShadowRoots.set(clone, clonedShadow);

            for(const child of shadow.childNodes) {
                clonedShadow.appendChild(
                    (child.nodeType === ELEMENT_NODE)
                        ? cloneWithShadow(child as Element, targetDocument)
                        : targetDocument.importNode(child, true)
                );
            }
        }
    }

    for(const child of readProperty<NodeListOf<ChildNode>>(node, "childNodes") as NodeListOf<ChildNode>) {
        if(child.nodeType === ELEMENT_NODE) {
            clone.appendChild(cloneWithShadow(child as Element, targetDocument));
        } else {
            clone.appendChild(targetDocument.importNode(child, true));
        }
    }

    return clone;
}