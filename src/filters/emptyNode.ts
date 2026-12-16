import { type TransformCallback } from "../types.js";
import { configurable } from "../util.callback.js";
import {
    callMethod,
    ELEMENT_NODE,
    getComputedStyleOf,
    getOwnerDocument,
    getTagName,
    getVirtualShadowRoot,
    readProperty,
    TEXT_NODE
} from "../util.dom.js";


const HTML_NAMESPACE: string = "http://www.w3.org/1999/xhtml";
// Whitespace rendered along with the surrounding line: of inline elements, or of those without a box
const INLINE_DISPLAY_PATTERN: RegExp = /^(inline|contents)$/;
// As collapsed by HTML: not any Unicode whitespace (e.g., no-break spaces)
const WHITESPACE_PATTERN: RegExp = /^[ \t\n\f\r]+$/;
const SPACE: string = " ";

const EMPTY: number = 0;
const WHITESPACE: number = 1;
const CONTENT: number = 2;


export interface EmptyNodeSettings {
    // Of a meaning even when empty: by being void, by structure, or by what they stand for
    preservedTagNames: readonly string[];
}


export const DEFAULT_SETTINGS: Readonly<EmptyNodeSettings> = Object.freeze({
    preservedTagNames: Object.freeze([
        // Void
        "AREA", "BASE", "BR", "COL", "EMBED", "HR", "IMG", "INPUT", "LINK", "META", "PARAM", "SOURCE", "TRACK", "WBR",
        // Structure
        "BODY", "COLGROUP", "HEAD", "HTML", "TD", "TH", "TR",
        // Content of their own, or a placeholder
        "AUDIO", "CANVAS", "FRAME", "IFRAME", "OBJECT", "OPTION", "SLOT", "TEMPLATE", "TEXTAREA", "VIDEO"
    ])
});


function removeEmptyTexts(parent: Node | null): void {
    if(!parent) return;

    for(const child of [ ...readProperty<NodeListOf<ChildNode>>(parent, "childNodes") as NodeListOf<ChildNode> ]) {
        if((readProperty<number>(child, "nodeType") === TEXT_NODE) && !child.nodeValue) {
            callMethod<void>(child, "remove");
        }
    }
}

/**
 * Content of an element: none, whitespace only, or any other (by attributes, shadow root, text, comments, or a preserved element).
 */
function getContent(element: Element, preservedTagNames: readonly string[]): number {
    if(readProperty<string | null>(element, "namespaceURI") !== HTML_NAMESPACE) return CONTENT;
    if(preservedTagNames.includes(getTagName(element).toUpperCase())) return CONTENT;
    if(callMethod<boolean>(element, "hasAttributes")) return CONTENT;
    if(getVirtualShadowRoot(element)) return CONTENT;

    let content: number = EMPTY;

    for(const child of readProperty<NodeListOf<ChildNode>>(element, "childNodes") as NodeListOf<ChildNode>) {
        const nodeType: number = readProperty<number>(child, "nodeType") as number;

        if(nodeType === TEXT_NODE) {
            if(!child.nodeValue) continue;
            if(!WHITESPACE_PATTERN.test(child.nodeValue)) return CONTENT;

            content = WHITESPACE;

            continue;
        }

        // Comments and the like: content as such
        if(nodeType !== ELEMENT_NODE) return CONTENT;

        content = Math.max(content, getContent(child as Element, preservedTagNames));

        if(content === CONTENT) return CONTENT;
    }

    return content;
}

function create(settings: Partial<EmptyNodeSettings>): TransformCallback {
    const preservedTagNames: readonly string[] = (settings.preservedTagNames ?? DEFAULT_SETTINGS.preservedTagNames)
        .map((tagName: string) => tagName.toUpperCase());

    return (liveElement: Element, virtualElement: Element): Node | null | void => {
        removeEmptyTexts(virtualElement);
        removeEmptyTexts(getVirtualShadowRoot(virtualElement));

        // Of the virtual DOM: as left by previous transforms (e.g., whitespace collapsed)
        const content: number = getContent(virtualElement, preservedTagNames);

        if(content === CONTENT) return;
        if(content === EMPTY) return null;

        // Whitespace only: kept as a space where it separates the surrounding line (e.g., 'a<span> </span>b')
        const display: string | undefined = getComputedStyleOf(liveElement)?.display;

        // Not to be told where no style is computed (e.g., an element created, not rendered)
        if(!display) return;

        return INLINE_DISPLAY_PATTERN.test(display)
            ? callMethod<Text>(getOwnerDocument(virtualElement), "createTextNode", SPACE)
            : null;
    };
}


/**
 * Remove nodes without content: empty text, and elements without attributes or anything but whitespace and such elements.
 */
export default configurable<EmptyNodeSettings>(create);