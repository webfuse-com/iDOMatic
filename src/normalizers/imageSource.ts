import { type TransformCallback } from "../types.js";
import { callMethod, readProperty } from "../util.dom.js";
import { configurable, hasTagName, IMAGE_TAG_NAME } from "./util.js";


const SOURCE_ATTRIBUTE_NAME: string = "src";


// No settings as of yet: configurable as all normalizers
export interface ImageSourceSettings {}


export const DEFAULT_SETTINGS: Readonly<ImageSourceSettings> = Object.freeze({});


function create(_settings: Partial<ImageSourceSettings>): TransformCallback {
    return (liveElement: Element, virtualElement: Element): void => {
        if(!hasTagName(virtualElement, [ IMAGE_TAG_NAME ])) return;

        // Off the live DOM: sources are selected for it only (none yet where lazily loaded)
        const currentSource: string = readProperty<string>(liveElement, "currentSrc") ?? "";

        // Resolved, to compare: 'src' as is where it is the source shown (e.g., relative)
        if(!currentSource || (currentSource === readProperty<string>(liveElement, SOURCE_ATTRIBUTE_NAME))) return;

        callMethod<void>(virtualElement, "setAttribute", SOURCE_ATTRIBUTE_NAME, currentSource);
    };
}


/**
 * Make the source an image shows of those it offers (e.g., by 'srcset' or 'picture') its 'src'.
 */
export default configurable<ImageSourceSettings>(create);