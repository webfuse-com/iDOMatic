import {
    ELEMENT_NODE,
    getComputedStyleOf,
    getLiveCounterpart,
    getTagName,
    getVirtualShadowRoot,
    readProperty,
    TEXT_NODE
} from "../util.dom.js";


// Text that is not rendered as such: whitespace may matter to it (e.g., line comments)
const RAW_TEXT_TAG_NAMES: string[] = [ "SCRIPT", "STYLE" ];

// As collapsed by HTML: not any Unicode whitespace (e.g., no-break spaces)
const WHITESPACE_PATTERN: RegExp = /[ \t\n\f\r]+/g;
// Line breaks kept: spaces and tabs collapsed, also around them
const SPACE_PATTERN: RegExp = /[ \t\f\r]+/g;
const SPACES_AROUND_BREAK_PATTERN: RegExp = / ?\n ?/g;
const LEADING_SPACE_PATTERN: RegExp = /^ /;

// Of a run of whitespace: along a line (entered), not rendered (skipped), or else in between (ending it)
const INLINE: string = "inline";
const NONE: string = "none";
const IN_BETWEEN: string = "in-between";
const NONE_DISPLAY: string = "none";
// Rendered along a line, their whitespace with it ('contents': of no box)
const INLINE_DISPLAYS: string[] = [ "inline", "contents" ];
// Of content of their own, though inline (e.g., an image): in between
const REPLACED_TAG_NAMES: string[] = [
    "AUDIO", "BR", "CANVAS", "EMBED", "IFRAME", "IMG", "INPUT", "MATH", "OBJECT", "SELECT", "SVG", "TEXTAREA", "VIDEO", "WBR"
];

// Of 'white-space-collapse': all collapsed, line breaks kept, or else preserved
const COLLAPSE: string = "collapse";
const PRESERVE_BREAKS: string = "preserve-breaks";
// Of the legacy 'white-space' (where 'white-space-collapse' is unsupported): by keyword
const LEGACY_COLLAPSE_KEYWORDS: Record<string, string> = {
    normal: COLLAPSE,
    nowrap: COLLAPSE,
    "pre-line": PRESERVE_BREAKS
};


/**
 * How whitespace is collapsed: of 'white-space-collapse', or of the legacy keyword.
 */
function getCollapse(style: CSSStyleDeclaration): string {
    const collapse: string | undefined = (style as any).whiteSpaceCollapse;

    if(collapse) return collapse;

    return LEGACY_COLLAPSE_KEYWORDS[style.whiteSpace] ?? style.whiteSpace;
}

function collapseText(text: string, collapse: string): string {
    return (collapse === PRESERVE_BREAKS)
        ? text.replace(SPACE_PATTERN, " ").replace(SPACES_AROUND_BREAK_PATTERN, "\n")
        : text.replace(WHITESPACE_PATTERN, " ");
}


/**
 * How an element takes part in a run of whitespace: rendered along with it (inline), not rendered (none), or in between.
 */
function getFlow(element: Element, collapse: string): string {
    // Off the live DOM: styles are computed for it only (none known: in between, to be safe)
    const liveElement: Element | null = getLiveCounterpart(element);
    const style: CSSStyleDeclaration | null = liveElement && getComputedStyleOf(liveElement);

    if(!style) return IN_BETWEEN;
    if(style.display === NONE_DISPLAY) return NONE;

    // Of content of its own (e.g., an image), or whitespace collapsed otherwise: in between
    if(
        !INLINE_DISPLAYS.includes(style.display)
        || REPLACED_TAG_NAMES.includes(getTagName(element).toUpperCase())
        || (getCollapse(style) !== collapse)
    ) return IN_BETWEEN;

    return INLINE;
}

function collapseRun(parent: Node, collapse: string, run: { isAfterSpace: boolean }): void {
    for(const child of readProperty<NodeListOf<ChildNode>>(parent, "childNodes") as NodeListOf<ChildNode>) {
        const nodeType: number = readProperty<number>(child, "nodeType") as number;

        if(nodeType === ELEMENT_NODE) {
            const flow: string = getFlow(child as Element, collapse);

            if(flow === INLINE) {
                collapseRun(child, collapse, run);
            } else if(flow === IN_BETWEEN) {
                // Content in between: a run of its own on either side
                run.isAfterSpace = false;
            }

            continue;
        }

        // Comments, not rendered: not in between
        if(nodeType !== TEXT_NODE) continue;

        let text: string = collapseText(child.nodeValue ?? "", collapse);

        if(run.isAfterSpace) {
            text = text.replace(LEADING_SPACE_PATTERN, "");
        }

        // Emptied: the run continues past it
        if(text) {
            run.isAfterSpace = text.endsWith(" ");
        }

        if(text !== child.nodeValue) {
            child.nodeValue = text;
        }
    }
}


/**
 * Collapse runs of whitespace that render as one space.
 */
export default function(liveElement: Element, virtualElement: Element): void {
    if(RAW_TEXT_TAG_NAMES.includes(getTagName(liveElement).toUpperCase())) return;
    const style: CSSStyleDeclaration | null = getComputedStyleOf(liveElement);

    // Whitespace possibly preserved where no style is computed
    if(!style) return;

    const collapse: string = getCollapse(style);

    if((collapse !== COLLAPSE) && (collapse !== PRESERVE_BREAKS)) return;

    for(const root of [ virtualElement, getVirtualShadowRoot(virtualElement) ]) {
        // Across neighbouring text nodes and into inline elements: one run of whitespace, as rendered along a line
        root && collapseRun(root, collapse, { isAfterSpace: false });
    }
}
