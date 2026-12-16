import { type TransformCallback } from "../types.js";
import { callMethod, getComputedStyleOf, getEventTypes, readProperty } from "../util.dom.js";
import { configurable, hasTagName } from "./util.js";


const POINTER_CURSOR: string = "pointer";
const ROLE_ATTRIBUTE_NAME: string = "role";
const HANDLER_PREFIX: string = "on";
// Delegating listeners commonly: neither to be given a role, nor to keep their descendants from one
const ROOT_TAG_NAMES: string[] = [ "HTML", "BODY" ];
// Of a meaning of their own: by tag, by role, or by editing
const INTERACTIVE_SELECTOR: string = [
    "a[href]",
    "area[href]",
    "audio[controls]",
    "button",
    "embed",
    "iframe",
    "input",
    "label",
    "object",
    "option",
    "select",
    "summary",
    "textarea",
    "video[controls]",
    "[contenteditable]:not([contenteditable=\"false\"])",
    // Interactive roles only: not structural ones (e.g., 'list'), keeping nothing within from being clickable
    ...[
        "button", "checkbox", "combobox", "link", "listbox", "menuitem", "menuitemcheckbox", "menuitemradio", "option",
        "radio", "searchbox", "slider", "spinbutton", "switch", "tab", "textbox"
    ].map((role: string) => `[role~="${role}"]`)
].join(", ");
// Of a meaning of its own: interactive, or of any role stated
const OWN_MEANING_SELECTOR: string = `${INTERACTIVE_SELECTOR}, [role]`;


export interface ClickSignalSettings {
    // Role of an element that only its cursor or its handlers show to be interactive
    role: string;
    // Types of events whose handlers (as property, or recorded listener) make an element clickable
    eventTypes: readonly string[];
}


export const DEFAULT_SETTINGS: Readonly<ClickSignalSettings> = Object.freeze({
    role: "button",
    eventTypes: Object.freeze([
        "click",
        "mousedown",
        "mouseup",
        "pointerdown",
        "pointerup"
    ])
});


function getParent(element: Element): Element | null {
    const parent: Element | null = readProperty<Element | null>(element, "parentElement") ?? null;

    if(parent) return parent;

    // Child of a shadow root: within its host
    return (callMethod<Node>(element, "getRootNode") as ShadowRoot).host ?? null;
}

function hasPointerCursor(element: Element): boolean {
    return getComputedStyleOf(element)?.cursor === POINTER_CURSOR;
}

function hasOwnPointerCursor(element: Element): boolean {
    const parent: Element | null = getParent(element);

    // Not inherited (e.g., within a link)
    return hasPointerCursor(element) && !(parent && hasPointerCursor(parent));
}

function hasHandler(element: Element, eventTypes: readonly string[]): boolean {
    const recordedTypes: Set<string> = getEventTypes(element);

    return eventTypes
        .some((type: string) => {
            const handlerName: string = `${HANDLER_PREFIX}${type}`;

            // As attribute, serialized already
            return recordedTypes.has(type)
                || (
                    !callMethod<boolean>(element, "hasAttribute", handlerName)
                    && (readProperty<unknown>(element, handlerName) ?? null) !== null
                );
        });
}

function isDelegating(element: Element): boolean {
    if(callMethod<Element | null>(element, "querySelector", INTERACTIVE_SELECTOR)) return true;

    // Descendants shown to be clickable themselves: by a cursor not inherited from the element
    if(hasPointerCursor(element)) return false;

    for(const descendant of callMethod<NodeListOf<Element>>(element, "querySelectorAll", "*")) {
        if(hasPointerCursor(descendant)) return true;
    }

    return false;
}

function isClickable(element: Element, eventTypes: readonly string[]): boolean {
    if(hasTagName(element, ROOT_TAG_NAMES)) return false;
    if(callMethod<boolean>(element, "matches", OWN_MEANING_SELECTOR)) return false;

    return hasOwnPointerCursor(element)
        || (hasHandler(element, eventTypes) && !isDelegating(element));
}

function hasClickableAncestor(element: Element, eventTypes: readonly string[]): boolean {
    for(let ancestor: Element | null = getParent(element); ancestor; ancestor = getParent(ancestor)) {
        if(isClickable(ancestor, eventTypes)) return true;
    }

    return false;
}

function create(settings: Partial<ClickSignalSettings>): TransformCallback {
    const role: string = settings.role ?? DEFAULT_SETTINGS.role;
    // As given: of a case of their own in the DOM
    const eventTypes: readonly string[] = settings.eventTypes ?? DEFAULT_SETTINGS.eventTypes;

    return (liveElement: Element, virtualElement: Element): void => {
        // Off the live DOM: styles are computed, and handlers are held, for it only
        if(!isClickable(liveElement, eventTypes)) return;

        // Within an interactive element, or one given a role itself: no nested interactive elements
        const parent: Element | null = getParent(liveElement);

        if(parent && callMethod<Element | null>(parent, "closest", INTERACTIVE_SELECTOR)) return;
        if(hasClickableAncestor(liveElement, eventTypes)) return;

        callMethod<void>(virtualElement, "setAttribute", ROLE_ATTRIBUTE_NAME, role);
    };
}


/**
 * Give an element that only its cursor or its handlers show to be clickable a role: of a button by default.
 * Listeners are read where recorded: by calling 'exposeEventListeners' before the page adds them.
 */
export default configurable<ClickSignalSettings>(create);