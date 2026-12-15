import { idiomize } from "./api.js";
import * as filters from "./filters/index.js";


declare global {
    interface Window {
        idomatic: {
            idiomize: typeof idiomize;
            filters: typeof filters;
        };
    }
}


window.idomatic = {
    idiomize,
    filters
};