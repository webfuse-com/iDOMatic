import { configurable } from "../util.callback.js";
import { callMethod, getTagName, readProperty } from "../util.dom.js";
const ROLE_ATTRIBUTE_NAME = "role";
const TOKEN_SEPARATOR_PATTERN = /[ \t\n\f\r]+/;
const HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
const SECTIONING_SELECTOR = [
  "article",
  "aside",
  "main",
  "nav",
  "section",
  '[role~="article"]',
  '[role~="complementary"]',
  '[role~="main"]',
  '[role~="navigation"]',
  '[role~="region"]'
].join(", ");
const LIST_SELECTOR = "ol, ul, menu";
const GRID_SELECTOR = '[role~="grid"], [role~="treegrid"]';
const NAME_ATTRIBUTE_NAMES = ["aria-label", "aria-labelledby", "title"];
const INPUT_ROLES = {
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
const INPUT_TYPES = [
  "button",
  "checkbox",
  "color",
  "date",
  "datetime-local",
  "email",
  "file",
  "hidden",
  "image",
  "month",
  "number",
  "password",
  "radio",
  "range",
  "reset",
  "search",
  "submit",
  "tel",
  "text",
  "time",
  "url",
  "week"
];
const LIST_INPUT_TYPES = ["email", "search", "tel", "text", "url"];
const TAG_ROLES = {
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
const DEFAULT_SETTINGS = Object.freeze({});
function getAttribute(element, attributeName) {
  return callMethod(element, "getAttribute", attributeName);
}
function hasAttribute(element, attributeName) {
  return callMethod(element, "hasAttribute", attributeName);
}
function isNamed(element) {
  return NAME_ATTRIBUTE_NAMES.some((name) => !!getAttribute(element, name)?.trim());
}
function getParent(element) {
  return readProperty(element, "parentElement") ?? null;
}
function closest(element, selector) {
  const parent = getParent(element);
  return parent && callMethod(parent, "closest", selector);
}
function getInputRole(element) {
  const attributeType = (getAttribute(element, "type") ?? "").trim().toLowerCase();
  const type = INPUT_TYPES.includes(attributeType) ? attributeType : "text";
  if (LIST_INPUT_TYPES.includes(type) && hasAttribute(element, "list")) return "combobox";
  return INPUT_ROLES[type] ?? null;
}
function getImplicitRoles(element) {
  const tagName = getTagName(element).toUpperCase();
  switch (tagName) {
    case "A":
    case "AREA":
      return hasAttribute(element, "href") ? ["link"] : tagName === "A" ? ["generic"] : [];
    case "IMG":
      return getAttribute(element, "alt") === "" ? ["presentation", "none"] : ["img"];
    case "INPUT": {
      const role = getInputRole(element);
      return role ? [role] : [];
    }
    case "SELECT": {
      const size = parseInt(getAttribute(element, "size") ?? "", 10);
      return hasAttribute(element, "multiple") || size > 1 ? ["listbox"] : ["combobox"];
    }
    case "HEADER":
      return closest(element, SECTIONING_SELECTOR) ? ["generic"] : ["banner"];
    case "FOOTER":
      return closest(element, SECTIONING_SELECTOR) ? ["generic"] : ["contentinfo"];
    case "LI": {
      const parent = getParent(element);
      return parent && callMethod(parent, "matches", LIST_SELECTOR) ? ["listitem"] : ["generic"];
    }
    case "TD":
      return closest(element, GRID_SELECTOR) ? ["gridcell"] : ["cell"];
    case "TH": {
      const scope = (getAttribute(element, "scope") ?? "").trim().toLowerCase();
      return scope === "col" ? ["columnheader"] : scope === "row" ? ["rowheader"] : [];
    }
    case "SECTION":
      return isNamed(element) ? ["region"] : ["generic"];
    case "FORM":
      return isNamed(element) ? ["form"] : [];
    default:
      return TAG_ROLES[tagName] ? [TAG_ROLES[tagName]] : [];
  }
}
function create(_settings) {
  return (liveElement, virtualElement) => {
    const role = getAttribute(virtualElement, ROLE_ATTRIBUTE_NAME);
    if (role === null) return;
    if (readProperty(virtualElement, "namespaceURI") !== HTML_NAMESPACE) return;
    const firstRole = role.trim().toLowerCase().split(TOKEN_SEPARATOR_PATTERN)[0];
    if (!firstRole || !getImplicitRoles(liveElement).includes(firstRole)) return;
    callMethod(virtualElement, "removeAttribute", ROLE_ATTRIBUTE_NAME);
  };
}
var implicitRole_default = configurable(create);
export {
  DEFAULT_SETTINGS,
  implicitRole_default as default
};
