const REGISTRY_KEY: symbol = Symbol.for("IxDOM.registry");

// Only forms and documents expose named items that shadow their DOM members (e.g., <input name="matches">)
const ELEMENT_PROTOTYPES: object[] = [ HTMLElement.prototype, Element.prototype, Node.prototype, EventTarget.prototype ];
const DOCUMENT_PROTOTYPES: object[] = [ Document.prototype, Node.prototype, EventTarget.prototype ];
const FOREIGN_FORM_TAG: string = "[object HTMLFormElement]";
const FOREIGN_DOCUMENT_TAGS: string[] = [ "[object HTMLDocument]", "[object Document]", "[object XMLDocument]" ];

const hasOwnProperty: (this: object, property: string) => boolean = Object.prototype.hasOwnProperty;
const nativeDescriptors: Map<object[], Map<string, PropertyDescriptor | null>> = new Map([
    [ ELEMENT_PROTOTYPES, new Map() ],
    [ DOCUMENT_PROTOTYPES, new Map() ]
]);
const foreignPrototypes: WeakMap<object, object[] | null> = new WeakMap();
const clonedShadowRoots: WeakMap<Element, ShadowRoot> = new WeakMap();

/**
 * State shared by all instances of the library within a realm, and readable across same-origin realms.
 */
export interface Registry {
    closedShadowRoots: WeakMap<Element, ShadowRoot>;
    isExposingClosedShadowRoots: boolean;
}

export const registry: Registry = ((globalThis as any)[REGISTRY_KEY] ??= {
    closedShadowRoots: new WeakMap(),
    isExposingClosedShadowRoots: false
});

const openOrClosedShadowRoot: ((element: Element) => ShadowRoot | null) | undefined =
    (globalThis as any).chrome?.dom?.openOrClosedShadowRoot;


function getShadowedPrototypes(node: Node): object[] | null {
    if(node instanceof HTMLFormElement) return ELEMENT_PROTOTYPES;
    if(node instanceof Element) return null;
    if(node instanceof Document) return DOCUMENT_PROTOTYPES;
    if(node instanceof Node) return null;

    // Node of another realm (e.g., within a frame)
    let prototypes: object[] | null | undefined = foreignPrototypes.get(node);

    if(prototypes === undefined) {
        const tag: string = Object.prototype.toString.call(node);

        prototypes = (tag === FOREIGN_FORM_TAG)
            ? ELEMENT_PROTOTYPES
            : (FOREIGN_DOCUMENT_TAGS.includes(tag) ? DOCUMENT_PROTOTYPES : null);

        foreignPrototypes.set(node, prototypes);
    }

    return prototypes;
}

function getNativeDescriptor(prototypes: object[], property: string): PropertyDescriptor | null {
    const descriptors: Map<string, PropertyDescriptor | null> = nativeDescriptors.get(prototypes) as Map<string, PropertyDescriptor | null>;

    let descriptor: PropertyDescriptor | null | undefined = descriptors.get(property);

    if(descriptor === undefined) {
        descriptor = null;

        for(const prototype of prototypes) {
            descriptor = Object.getOwnPropertyDescriptor(prototype, property) ?? null;

            if(descriptor) break;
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

    const prototypes: object[] | null = getShadowedPrototypes(node);
    const descriptor: PropertyDescriptor | null = prototypes && getNativeDescriptor(prototypes, property);

    if(!descriptor) return (node as any)[property];

    return (descriptor.get ? descriptor.get.call(node) : descriptor.value) as T | undefined;
}

/**
 * Call a method as defined by the DOM, even where a form control or named item shadows it.
 */
export function callMethod<T>(node: Node, method: string, ...args: unknown[]): T {
    if(!hasOwnProperty.call(node, method)) return (node as any)[method](...args);

    const prototypes: object[] | null = getShadowedPrototypes(node);
    const descriptor: PropertyDescriptor | null = prototypes && getNativeDescriptor(prototypes, method);

    return (descriptor?.value ?? (node as any)[method]).apply(node, args);
}

export function getTagName(element: Element): string {
    return readProperty<string>(element, "tagName") as string;
}

export function getOwnerDocument(node: Node): Document {
    return readProperty<Document>(node, "ownerDocument") as Document;
}

/**
 * Record closed shadow roots attached from now on, so they can be traversed.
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

export function getShadowRoot(element: Element): ShadowRoot | null {
    const shadowRoot: ShadowRoot | null = readProperty<ShadowRoot | null>(element, "shadowRoot")
        ?? registry.closedShadowRoots.get(element)
        ?? (element as any).openOrClosedShadowRoot
        ?? openOrClosedShadowRoot?.(element)
        ?? null;

    if(shadowRoot || (element instanceof Element)) return shadowRoot;

    // Element of another realm: closed shadow roots are recorded by the instance exposing them there
    try {
        const view: any = getOwnerDocument(element)?.defaultView;

        return (view?.[REGISTRY_KEY] as Registry | undefined)?.closedShadowRoots.get(element) ?? null;
    } catch {
        return null;
    }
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
                    (child.nodeType === Node.ELEMENT_NODE)
                        ? cloneWithShadow(child as Element, targetDocument)
                        : targetDocument.importNode(child, true)
                );
            }
        }
    }

    for(const child of readProperty<NodeListOf<ChildNode>>(node, "childNodes") as NodeListOf<ChildNode>) {
        if(child.nodeType === Node.ELEMENT_NODE) {
            clone.appendChild(cloneWithShadow(child as Element, targetDocument));
        } else {
            clone.appendChild(targetDocument.importNode(child, true));
        }
    }

    return clone;
}