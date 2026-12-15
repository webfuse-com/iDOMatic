import { idiomize } from "./api.js";
import * as filters from "./filters/index.js";
import * as normalizers from "./normalizers/index.js";


declare global {
    interface Window {
        idomatic: {
            idiomize: typeof idiomize;
            filters: typeof filters;
            normalizers: typeof normalizers;
        };
    }
}


window.idomatic = {
    idiomize,
    filters,
    normalizers
};