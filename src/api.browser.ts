import { exposeClosedShadowRoots, exposeEventListeners, idiomize } from "./api.js";
import * as filters from "./filters/index.js";
import * as normalizers from "./normalizers/index.js";


declare global {
    interface Window {
        idomatic: {
            idiomize: typeof idiomize;
            exposeClosedShadowRoots: typeof exposeClosedShadowRoots;
            exposeEventListeners: typeof exposeEventListeners;
            filters: typeof filters;
            normalizers: typeof normalizers;
        };
    }
}


window.idomatic = {
    idiomize,
    exposeClosedShadowRoots,
    exposeEventListeners,
    filters,
    normalizers
};