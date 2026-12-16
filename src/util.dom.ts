const REGISTRY_KEY: symbol = Symbol.for("IxDOM.registry");

// Only forms and documents expose named items that shadow their DOM members (e.g., <input name="matches">)
const SHADOWING_TAGS: string[] = [ "[object HTMLFormElement]", "[object HTMLDocument]", "[object Document]", "[object XMLDocument]" ];

const hasOwnProperty: (this: object, property: string) => boolean = Object.prototype.hasOwnProperty;
const toStringTag: (this: unknown) => string = Object.prototype.toString;
// By prototype: of the realm of the node read (e.g., a frame, or a DOM implementation such as jsdom)
const nativeDescriptors: WeakMap<object, Map<string, PropertyDescriptor | null>> = new WeakMap();
const clonedShadowRoots: WeakMap<Element, ShadowRoot> = new WeakMap();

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
    eventTypes: WeakMap<EventTarget, Set<string>>;
    isExposingEventListeners: boolean;
}

export const registry: Registry = ((globalThis as any)[REGISTRY_KEY] ??= {
    closedShadowRoots: new WeakMap(),
    isExposingClosedShadowRoots: false,
    eventTypes: new WeakMap(),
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

/**
 * Record the types of event listeners added from now on, so they can be read.
 * To be called before the page adds them (e.g., at document start).
 */
export function exposeEventListeners(): void {
    if(registry.isExposingEventListeners) return;

    registry.isExposingEventListeners = true;

    EventTarget.prototype.addEventListener = new Proxy(EventTarget.prototype.addEventListener, {
        apply(target: EventTarget["addEventListener"], thisArg: EventTarget, args: Parameters<EventTarget["addEventListener"]>): void {
            Reflect.apply(target, thisArg, args);

            // Not added without a listener
            if(!args[1]) return;

            let types: Set<string> | undefined = registry.eventTypes.get(thisArg);

            if(!types) {
                types = new Set();

                registry.eventTypes.set(thisArg, types);
            }

            // Removal is not recorded: a listener may have been removed since
            types.add(String(args[0]).toLowerCase());
        }
    });
}

export function getEventTypes(element: Element): Set<string> {
    return getRegistry(element).eventTypes.get(element) ?? new Set();
}

export function getShadowRoot(element: Element): ShadowRoot | null {
    return readProperty<ShadowRoot | null>(element, "shadowRoot")
        ?? getRegistry(element).closedShadowRoots.get(element)
        ?? (element as any).openOrClosedShadowRoot
        ?? openOrClosedShadowRoot?.(element)
        ?? null;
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