import { type TransformCallback } from "../types.js";
import { configurable } from "../util.callback.js";
import {
    callMethod,
    ELEMENT_NODE,
    getComputedStyleOf,
    getLiveCounterpart,
    getTagName,
    getVirtualShadowRoot,
    readProperty,
    TEXT_NODE
} from "../util.dom.js";


const HTML_NAMESPACE: string = "http://www.w3.org/1999/xhtml";
// As defined by the DOM: not to depend on a realm's 'Node'
const COMMENT_NODE: number = 8;
// As collapsed by HTML: not any Unicode whitespace (e.g., no-break spaces)
const WHITESPACE_PATTERN: RegExp = /^[ \t\n\f\r]*$/;
// No box of its own: its children laid out as if it was not there
const CONTENTS_DISPLAY: string = "contents";
const INLINE_DISPLAY_PREFIX: string = "inline";
const BLOCK_DISPLAY_PATTERN: RegExp = /^(block|flex|flow-root|grid|list-item|table)\b/;
const INLINE: string = "inline";
const BLOCK: string = "block";


export interface WrapperSettings {
    // Of no meaning of their own: generic
    tagNames: readonly string[];
}


export const DEFAULT_SETTINGS: Readonly<WrapperSettings> = Object.freeze({
    tagNames: Object.freeze([ "DIV", "SPAN" ])
});


/**
 * How an element takes part in its parent's layout: on a line of its own (block), within one (inline), or else as displayed.
 */
function getOuterDisplay(display: string): string {
    if(display.startsWith(INLINE_DISPLAY_PREFIX)) return INLINE;
    if(BLOCK_DISPLAY_PATTERN.test(display)) return BLOCK;

    return display;
}

/**
 * The only element a wrapper has, besides whitespace and comments: none where it has text or more elements.
 */
function getOnlyChild(element: Element): { child: Element | null; hasWhitespace: boolean } {
    let child: Element | null = null;
    let hasWhitespace: boolean = false;

    for(const node of readProperty<NodeListOf<ChildNode>>(element, "childNodes") as NodeListOf<ChildNode>) {
        const nodeType: number = readProperty<number>(node, "nodeType") as number;

        if(nodeType === ELEMENT_NODE) {
            if(child) return { child: null, hasWhitespace };

            child = node as Element;

            continue;
        }

        if(nodeType === TEXT_NODE) {
            if(!WHITESPACE_PATTERN.test(node.nodeValue ?? "")) return { child: null, hasWhitespace };

            hasWhitespace ||= !!node.nodeValue;

            continue;
        }

        if(nodeType !== COMMENT_NODE) return { child: null, hasWhitespace };
    }

    return { child, hasWhitespace };
}

function create(settings: Partial<WrapperSettings>): TransformCallback {
    const tagNames: readonly string[] = (settings.tagNames ?? DEFAULT_SETTINGS.tagNames)
        .map((tagName: string) => tagName.toUpperCase());

    return (liveElement: Element, virtualElement: Element): Element | void => {
        if(readProperty<string | null>(virtualElement, "namespaceURI") !== HTML_NAMESPACE) return;
        if(!tagNames.includes(getTagName(virtualElement).toUpperCase())) return;

        // Of a meaning of its own: by attributes (e.g., a class, a language), or content of its own
        if(callMethod<boolean>(virtualElement, "hasAttributes")) return;
        if(getVirtualShadowRoot(virtualElement)) return;

        // Of the virtual DOM: as left by the transforms of the children (e.g., a sibling removed)
        const { child, hasWhitespace } = getOnlyChild(virtualElement);

        if(!child) return;

        // Off the live DOM: styles are computed for it only (for a replacement, of the element it stands for)
        const liveChild: Element = getLiveCounterpart(child) ?? child;

        const display: string | undefined = getComputedStyleOf(liveElement)?.display;
        const childDisplay: string | undefined = getComputedStyleOf(liveChild)?.display;

        // Not to be told where no style is computed
        if((display === undefined) || (childDisplay === undefined)) return;

        const isContents: boolean = display === CONTENTS_DISPLAY;
        const outerDisplay: string = getOuterDisplay(display);

        // Lines kept as they are: a block around a block, inline around inline (e.g., not a block around a span)
        if(!isContents && (outerDisplay !== getOuterDisplay(childDisplay))) return;

        // Whitespace beside the child rendered along with the line: not to be lost (e.g., '<span> <a>x</a> </span>')
        if(hasWhitespace && (isContents || (outerDisplay === INLINE))) return;

        // A child of its own: the walk continues in it
        return child;
    };
}


/**
 * Replace generic wrappers by the only element they wrap: of no meaning of their own, nor of a line break.
 */
export default configurable<WrapperSettings>(create);
