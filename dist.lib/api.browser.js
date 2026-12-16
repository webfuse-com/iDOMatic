import { exposeClosedShadowRoots, exposeEventListeners, idiomize, idiomizeElement } from "./api.js";
import * as filters from "./filters/index.js";
import * as normalizers from "./normalizers/index.js";
window.idomatic = {
  idiomize,
  idiomizeElement,
  exposeClosedShadowRoots,
  exposeEventListeners,
  filters,
  normalizers
};
