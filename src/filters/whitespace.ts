import { getTagName, getVirtualShadowRoot, readProperty } from "../util.dom.js";


// Text that is not rendered as such: whitespace may matter to it (e.g., line comments)
const RAW_TEXT_TAG_NAMES: string[] = [ "SCRIPT", "STYLE" ];

const PRESERVED_WHITESPACE_PATTERN: RegExp = /^(pre|break-spaces)/;
const WHITESPACE_PATTERN: RegExp = /\s+/g;


/**
 * Collapse runs of whitespace that render as one space.
 */
export default function(liveElement: Element, virtualElement: Element): void {
    if(RAW_TEXT_TAG_NAMES.includes(getTagName(liveElement).toUpperCase())) return;
    if(PRESERVED_WHITESPACE_PATTERN.test(getComputedStyle(liveElement).whiteSpace)) return;

    for(const root of [ virtualElement, getVirtualShadowRoot(virtualElement) ]) {
        if(!root) continue;

        for(const child of readProperty<NodeListOf<ChildNode>>(root, "childNodes") as NodeListOf<ChildNode>) {
            if(child.nodeType !== Node.TEXT_NODE) continue;

            const text: string = (child.nodeValue ?? "").replace(WHITESPACE_PATTERN, " ");

            if(text !== child.nodeValue) {
                child.nodeValue = text;
            }
        }
    }
}