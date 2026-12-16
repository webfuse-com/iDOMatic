export declare const ELEMENT_NODE: number;
export declare const TEXT_NODE: number;
export declare const DOCUMENT_NODE: number;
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
export declare const registry: Registry;
/**
 * Read a property as defined by the DOM, even where a form control or named item shadows it.
 */
export declare function readProperty<T>(node: Node, property: string): T | undefined;
/**
 * Call a method as defined by the DOM, even where a form control or named item shadows it.
 */
export declare function callMethod<T>(node: Node, method: string, ...args: unknown[]): T;
export declare function getTagName(element: Element): string;
export declare function getOwnerDocument(node: Node): Document;
/**
 * Style computed by the element's own window, or this realm's where its document has none (e.g., one created by 'createHTMLDocument').
 * None only outside a browser, where neither exists (e.g., Node, with a jsdom document without a window).
 */
export declare function getComputedStyleOf(element: Element, pseudoElement?: string): CSSStyleDeclaration | null;
/**
 * Record closed shadow roots attached from now on, so they can be traversed.
 * To be called before the page attaches them (e.g., at document start).
 */
export declare function exposeClosedShadowRoots(): void;
/**
 * Record event listeners added and removed from now on, so they can be read.
 * To be called before the page adds them (e.g., at document start). A 'once' listener is unrecorded once it fired, by a
 * marker of its own run right after it: not where the listener stops immediate propagation.
 */
export declare function exposeEventListeners(): void;
export declare function getEventTypes(element: Element): Set<string>;
export declare function getShadowRoot(element: Element): ShadowRoot | null;
/**
 * The element a clone was cloned from: none for elements not cloned (e.g., created by a callback).
 */
export declare function getCloneSource(clone: Element): Element | null;
export declare function setLiveCounterpart(virtualElement: Element, liveElement: Element): void;
/**
 * The live element a virtual one stands for, as visited (or cloned): none where unknown (e.g., not visited yet, nor cloned).
 */
export declare function getLiveCounterpart(virtualElement: Element): Element | null;
export declare function getVirtualShadowRoot(virtualElement: Element): ShadowRoot | null;
export declare function cloneWithShadow(node: Element, targetDocument: Document): Element;
