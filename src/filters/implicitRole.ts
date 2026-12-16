import { type TransformCallback } from "../types.js";
import { configurable } from "../util.callback.js";
import { callMethod, getTagName, readProperty } from "../util.dom.js";


const ROLE_ATTRIBUTE_NAME: string = "role";
const TOKEN_SEPARATOR_PATTERN: RegExp = /[ \t\n\f\r]+/;
const HTML_NAMESPACE: string = "http://www.w3.org/1999/xhtml";
// Scoping 'header' and 'footer' to their section: no landmarks within (by tag or role)
const SECTIONING_SELECTOR: string = [
    "article", "aside", "main", "nav", "section",
    "[role~=\"article\"]", "[role~=\"complementary\"]", "[role~=\"main\"]", "[role~=\"navigation\"]", "[role~=\"region\"]"
].join(", ");
const LIST_SELECTOR: string = "ol, ul, menu";
const GRID_SELECTOR: string = "[role~=\"grid\"], [role~=\"treegrid\"]";
// Named: of a role only then (e.g., 'section' as 'region')
const NAME_ATTRIBUTE_NAMES: string[] = [ "aria-label", "aria-labelledby", "title" ];

// By type: as the input is presented
const INPUT_ROLES: Record<string, string> = {
    button: "button",
    checkbox: "checkbox",
    email: "textbox",
    image: "button",
    number: "spinbutton",
    radio: "radio",
    range: "slider",
    reset: "button",
    search: "searchbox",
    submit: "button",
    tel: "textbox",
    text: "textbox",
    url: "textbox"
};
// Valid types: any other as text
const INPUT_TYPES: string[] = [
    "button", "checkbox", "color", "date", "datetime-local", "email", "file", "hidden", "image", "month", "number",
    "password", "radio", "range", "reset", "search", "submit", "tel", "text", "time", "url", "week"
];
// Suggesting values: of a combobox instead (e.g., 'list' of a datalist)
const LIST_INPUT_TYPES: string[] = [ "email", "search", "tel", "text", "url" ];

// Of the same role regardless of context
const TAG_ROLES: Record<string, string> = {
    ADDRESS: "group",
    ARTICLE: "article",
    ASIDE: "complementary",
    BLOCKQUOTE: "blockquote",
    BUTTON: "button",
    CAPTION: "caption",
    CODE: "code",
    DATALIST: "listbox",
    DD: "definition",
    DEL: "deletion",
    DETAILS: "group",
    DFN: "term",
    DIALOG: "dialog",
    DIV: "generic",
    DT: "term",
    EM: "emphasis",
    FIELDSET: "group",
    FIGURE: "figure",
    H1: "heading",
    H2: "heading",
    H3: "heading",
    H4: "heading",
    H5: "heading",
    H6: "heading",
    HGROUP: "group",
    HR: "separator",
    INS: "insertion",
    MAIN: "main",
    MARK: "mark",
    MENU: "list",
    METER: "meter",
    NAV: "navigation",
    OL: "list",
    OPTGROUP: "group",
    OPTION: "option",
    OUTPUT: "status",
    P: "paragraph",
    PROGRESS: "progressbar",
    SEARCH: "search",
    SPAN: "generic",
    STRONG: "strong",
    SUB: "subscript",
    SUP: "superscript",
    TABLE: "table",
    TBODY: "rowgroup",
    TEXTAREA: "textbox",
    TFOOT: "rowgroup",
    THEAD: "rowgroup",
    TIME: "time",
    TR: "row",
    UL: "list"
};


// No settings as of yet: configurable as all callbacks
export interface ImplicitRoleSettings {}


export const DEFAULT_SETTINGS: Readonly<ImplicitRoleSettings> = Object.freeze({});


function getAttribute(element: Element, attributeName: string): string | null {
    return callMethod<string | null>(element, "getAttribute", attributeName);
}

function hasAttribute(element: Element, attributeName: string): boolean {
    return callMethod<boolean>(element, "hasAttribute", attributeName);
}

function isNamed(element: Element): boolean {
    return NAME_ATTRIBUTE_NAMES.some((name: string) => !!getAttribute(element, name)?.trim());
}

function getParent(element: Element): Element | null {
    return readProperty<Element | null>(element, "parentElement") ?? null;
}

function closest(element: Element, selector: string): Element | null {
    const parent: Element | null = getParent(element);

    return parent && callMethod<Element | null>(parent, "closest", selector);
}

function getInputRole(element: Element): string | null {
    const attributeType: string = (getAttribute(element, "type") ?? "").trim().toLowerCase();
    // Missing or invalid: as text
    const type: string = INPUT_TYPES.includes(attributeType) ? attributeType : "text";

    if(LIST_INPUT_TYPES.includes(type) && hasAttribute(element, "list")) return "combobox";

    // Of no role here (e.g., 'password', 'date'): none to compare
    return INPUT_ROLES[type] ?? null;
}

/**
 * The role an element is of by its tag, in its context (live DOM): none where it depends on more (e.g., an unscoped 'th').
 */
function getImplicitRoles(element: Element): string[] {
    const tagName: string = getTagName(element).toUpperCase();

    switch(tagName) {
        case "A":
        case "AREA":
            return hasAttribute(element, "href") ? [ "link" ] : (tagName === "A") ? [ "generic" ] : [];
        case "IMG":
            // Decorative: either name of the same role
            return (getAttribute(element, "alt") === "") ? [ "presentation", "none" ] : [ "img" ];
        case "INPUT": {
            const role: string | null = getInputRole(element);

            return role ? [ role ] : [];
        }
        case "SELECT": {
            const size: number = parseInt(getAttribute(element, "size") ?? "", 10);

            return (hasAttribute(element, "multiple") || (size > 1)) ? [ "listbox" ] : [ "combobox" ];
        }
        case "HEADER":
            return closest(element, SECTIONING_SELECTOR) ? [ "generic" ] : [ "banner" ];
        case "FOOTER":
            return closest(element, SECTIONING_SELECTOR) ? [ "generic" ] : [ "contentinfo" ];
        case "LI": {
            const parent: Element | null = getParent(element);

            return (parent && callMethod<boolean>(parent, "matches", LIST_SELECTOR)) ? [ "listitem" ] : [ "generic" ];
        }
        case "TD":
            return closest(element, GRID_SELECTOR) ? [ "gridcell" ] : [ "cell" ];
        case "TH": {
            const scope: string = (getAttribute(element, "scope") ?? "").trim().toLowerCase();

            return (scope === "col") ? [ "columnheader" ] : (scope === "row") ? [ "rowheader" ] : [];
        }
        case "SECTION":
            return isNamed(element) ? [ "region" ] : [ "generic" ];
        case "FORM":
            return isNamed(element) ? [ "form" ] : [];
        default:
            return TAG_ROLES[tagName] ? [ TAG_ROLES[tagName] ] : [];
    }
}

function create(_settings: Partial<ImplicitRoleSettings>): TransformCallback {
    return (liveElement: Element, virtualElement: Element): void => {
        const role: string | null = getAttribute(virtualElement, ROLE_ATTRIBUTE_NAME);

        if(role === null) return;

        // HTML only: roles of other elements (e.g., SVG) not mapped here
        if(readProperty<string | null>(virtualElement, "namespaceURI") !== HTML_NAMESPACE) return;

        // The role is the first token: others fallbacks, of no use where it is native
        const firstRole: string | undefined = role.trim().toLowerCase().split(TOKEN_SEPARATOR_PATTERN)[0];

        // Off the live DOM: of the context as it is (e.g., ancestors, a 'list')
        if(!firstRole || !getImplicitRoles(liveElement).includes(firstRole)) return;

        callMethod<void>(virtualElement, "removeAttribute", ROLE_ATTRIBUTE_NAME);
    };
}


/**
 * Remove roles an element is of by its tag already (e.g., 'role="button"' of a button, 'role="list"' of a list).
 */
export default configurable<ImplicitRoleSettings>(create);