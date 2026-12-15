import { filter } from "./filter.js";


declare global {
    interface Window {
        idomatic: {
            filter: typeof filter;
        };
    }
}


window.idomatic = {
    filter
};