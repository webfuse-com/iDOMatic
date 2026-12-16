import { exposeClosedShadowRoots, exposeEventListeners, idiomize, idiomizeElement } from "./api.js";
import * as filters from "./filters/index.js";
import * as normalizers from "./normalizers/index.js";


declare global {
    interface Window {
        idomatic: {
            idiomize: typeof idiomize;
            idiomizeElement: typeof idiomizeElement;
            exposeClosedShadowRoots: typeof exposeClosedShadowRoots;
            exposeEventListeners: typeof exposeEventListeners;
            filters: typeof filters;
            normalizers: typeof normalizers;
        };
    }
}


window.idomatic = {
    idiomize,
    idiomizeElement,
    exposeClosedShadowRoots,
    exposeEventListeners,
    filters,
    normalizers
};