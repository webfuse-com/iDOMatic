import { type TransformCallback } from "../types.js";
import { rewriteURLAttributes } from "../util.url.js";
import { configurable } from "./util.js";


// Of a media type and parameters (e.g., 'image/png;base64'), and the data
const DATA_URL_PATTERN: RegExp = /^(\s*data:)([^,]*),([\s\S]*)$/i;


export interface DataURLSettings {
    // Data kept as is up to this length (e.g., short text, as of 'data:text/plain,Hello')
    maxDataLength: number;
    // Standing for the data left out
    placeholder: string;
}


export const DEFAULT_SETTINGS: Readonly<DataURLSettings> = Object.freeze({
    maxDataLength: 0,
    placeholder: "…"
});


function create(settings: Partial<DataURLSettings>): TransformCallback {
    const maxDataLength: number = settings.maxDataLength ?? DEFAULT_SETTINGS.maxDataLength;
    const placeholder: string = settings.placeholder ?? DEFAULT_SETTINGS.placeholder;

    return (_liveElement: Element, virtualElement: Element): void => {
        rewriteURLAttributes(virtualElement, (url: string): string => {
            const match: RegExpExecArray | null = DATA_URL_PATTERN.exec(url);

            // Not a data URL, short enough, or shortened already
            if(!match || (match[3].length <= maxDataLength) || (match[3] === placeholder)) return url;

            // The media type kept: of a meaning (e.g., an inline PNG), unlike encoded data
            return `${match[1]}${match[2]},${placeholder}`;
        });
    };
}


/**
 * Shorten data URLs to their media type (e.g., 'data:image/png;base64,…'): their data of no meaning, at a cost.
 */
export default configurable<DataURLSettings>(create);
