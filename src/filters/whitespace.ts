import { ELEMENT_NODE, getComputedStyleOf, getTagName, getVirtualShadowRoot, readProperty, TEXT_NODE } from "../util.dom.js";


// Text that is not rendered as such: whitespace may matter to it (e.g., line comments)
const RAW_TEXT_TAG_NAMES: string[] = [ "SCRIPT", "STYLE" ];

const PRESERVED_WHITESPACE_PATTERN: RegExp = /^(pre|break-spaces)/;
const WHITESPACE_PATTERN: RegExp = /\s+/g;
const LEADING_SPACE_PATTERN: RegExp = /^ /;


/**
 * Collapse runs of whitespace that render as one space.
 */
export default function(liveElement: Element, virtualElement: Element): void {
    if(RAW_TEXT_TAG_NAMES.includes(getTagName(liveElement).toUpperCase())) return;
    const style: CSSStyleDeclaration | null = getComputedStyleOf(liveElement);

    // Whitespace possibly preserved where no style is computed
    if(!style || PRESERVED_WHITESPACE_PATTERN.test(style.whiteSpace)) return;

    for(const root of [ virtualElement, getVirtualShadowRoot(virtualElement) ]) {
        if(!root) continue;

        // Across neighbouring text nodes too: one run of whitespace, even where split (e.g., by removed nodes)
        let isAfterSpace: boolean = false;

        for(const child of readProperty<NodeListOf<ChildNode>>(root, "childNodes") as NodeListOf<ChildNode>) {
            const nodeType: number = readProperty<number>(child, "nodeType") as number;

            // Content in between: a run of its own on either side (comments, not rendered, not in between)
            if(nodeType === ELEMENT_NODE) {
                isAfterSpace = false;

                continue;
            }

            if(nodeType !== TEXT_NODE) continue;

            let text: string = (child.nodeValue ?? "").replace(WHITESPACE_PATTERN, " ");

            if(isAfterSpace) {
                text = text.replace(LEADING_SPACE_PATTERN, "");
            }

            // Emptied: the run continues past it
            if(text) {
                isAfterSpace = text.endsWith(" ");
            }

            if(text !== child.nodeValue) {
                child.nodeValue = text;
            }
        }
    }
}