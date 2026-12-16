import {
    ELEMENT_NODE,
    getComputedStyleOf,
    getLiveCounterpart,
    getTagName,
    getVirtualShadowRoot,
    readProperty,
    TEXT_NODE
} from "../util.dom.js";



// Text not rendered as markup, or not as such (e.g., code, a value, a title): not to be collapsed
const RAW_TEXT_TAG_NAMES: readonly string[] = [ "IFRAME", "NOSCRIPT", "SCRIPT", "STYLE", "TEXTAREA", "TITLE" ];
// As collapsed by HTML: not any Unicode whitespace (e.g., no-break spaces)
const WHITESPACE_PATTERN: RegExp = /[ \t\n\f\r]+/g;
// Line breaks kept: spaces and tabs collapsed, also around them
const SPACE_PATTERN: RegExp = /[ \t\f\r]+/g;
const SPACES_AROUND_BREAK_PATTERN: RegExp = / ?\n ?/g;
const LEADING_SPACE_PATTERN: RegExp = /^ /;

// Of a run of whitespace: along a line (entered), not rendered (skipped), a line's edge (e.g., a block), or else in between
const INLINE: string = "inline";
const NONE: string = "none";
const LINE_EDGE: string = "line-edge";
const IN_BETWEEN: string = "in-between";
const NONE_DISPLAY: string = "none";
const CONTENTS_DISPLAY: string = "contents";
const INLINE_DISPLAY_PREFIX: string = "inline";
// Rendered along a line, their whitespace with it ('contents': of no box)
const INLINE_DISPLAYS: string[] = [ "inline", CONTENTS_DISPLAY ];
// Ending a line, and starting one after
const LINE_BREAK_TAG_NAMES: string[] = [ "BR" ];
// Of content of their own, though inline (e.g., an image): in between
const REPLACED_TAG_NAMES: string[] = [
    "AUDIO", "CANVAS", "EMBED", "IFRAME", "IMG", "INPUT", "MATH", "OBJECT", "SELECT", "SVG", "TEXTAREA", "VIDEO", "WBR"
];
const TRAILING_SPACE_PATTERN: RegExp = / $/;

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
 * Whether an element lays out its content in lines of its own (e.g., a block, an inline block, a table cell).
 */
function isBlockContainer(style: CSSStyleDeclaration): boolean {
    return !INLINE_DISPLAYS.includes(style.display) && (style.display !== NONE_DISPLAY);
}

/**
 * How an element takes part in a run of whitespace: rendered along with it (inline), not rendered (none), at a line's
 * edge (e.g., a block, a line break), or in between (e.g., an image).
 */
function getFlow(element: Element, collapse: string): string {
    // Off the live DOM: styles are computed for it only (none known: in between, to be safe)
    const liveElement: Element | null = getLiveCounterpart(element);
    const style: CSSStyleDeclaration | null = liveElement && getComputedStyleOf(liveElement);

    // None computed (e.g., an element created, not rendered): in between, to be safe
    if(!style?.display) return IN_BETWEEN;
    if(style.display === NONE_DISPLAY) return NONE;

    const tagName: string = getTagName(element).toUpperCase();

    if(LINE_BREAK_TAG_NAMES.includes(tagName)) return LINE_EDGE;

    // Block-level: on lines of its own (not an inline block, which is in between)
    if(!style.display.startsWith(INLINE_DISPLAY_PREFIX) && (style.display !== CONTENTS_DISPLAY)) return LINE_EDGE;

    // Of content of its own (e.g., an image), or whitespace collapsed otherwise: in between
    if(
        !INLINE_DISPLAYS.includes(style.display)
        || REPLACED_TAG_NAMES.includes(tagName)
        || (getCollapse(style) !== collapse)
    ) return IN_BETWEEN;

    return INLINE;
}

/**
 * A run of whitespace along a line: whether after a space (or a line's start), and the text it ends with so far.
 */
interface Run {
    isAfterSpace: boolean;
    lastText: Text | null;
}

/**
 * End a line: its trailing space not rendered.
 */
function endLine(run: Run): void {
    const text: string = run.lastText?.nodeValue ?? "";

    if(run.lastText && TRAILING_SPACE_PATTERN.test(text)) {
        run.lastText.nodeValue = text.replace(TRAILING_SPACE_PATTERN, "");
    }

    run.lastText = null;
    // Starting the next: its leading space not rendered either
    run.isAfterSpace = true;
}

function collapseRun(parent: Node, collapse: string, run: Run): void {
    for(const child of readProperty<NodeListOf<ChildNode>>(parent, "childNodes") as NodeListOf<ChildNode>) {
        const nodeType: number = readProperty<number>(child, "nodeType") as number;

        if(nodeType === ELEMENT_NODE) {
            const flow: string = getFlow(child as Element, collapse);

            if(flow === INLINE) {
                collapseRun(child, collapse, run);
            } else if(flow === LINE_EDGE) {
                endLine(run);
            } else if(flow === IN_BETWEEN) {
                // Content in between: a run of its own on either side
                run.isAfterSpace = false;
                run.lastText = null;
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
            run.lastText = child as Text;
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

    // Of lines of its own: whitespace at their edges not rendered (inline: left to the element of its lines)
    const isBlock: boolean = isBlockContainer(style);

    for(const root of [ virtualElement, getVirtualShadowRoot(virtualElement) ]) {
        if(!root) continue;

        // Across neighbouring text nodes and into inline elements: one run of whitespace, as rendered along a line
        const run: Run = { isAfterSpace: isBlock, lastText: null };

        collapseRun(root, collapse, run);

        isBlock && endLine(run);
    }
}