export * from "./types.js";

export * as filters from "./filters/index.js";
export * as normalizers from "./normalizers/index.js";

export { idiomize, idiomizeElement } from "./idiomize.js";

// Before the page attaches shadow roots or adds listeners: for transforms to read them
export { exposeClosedShadowRoots, exposeEventListeners } from "./util.dom.js";