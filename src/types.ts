export type FilterCallback = (liveElement: Element, virtualElement: Element) => Node | null | void;

export interface Filters {
    whitespace: boolean;
}

export interface FilterOptions {
    // Copy to filter instead of a fresh clone: the DOM itself to filter in place
    virtualDOM?: Document | Element;
    // Filter into same-origin frames
    crossFrame: boolean;
}