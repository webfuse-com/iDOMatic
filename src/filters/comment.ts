import { type TransformCallback } from "../types.js";
import { configurable } from "../util.callback.js";
import { callMethod, getVirtualShadowRoot, readProperty } from "../util.dom.js";


// As defined by the DOM: not to depend on a realm's 'Node'
const COMMENT_NODE: number = 8;


// No settings as of yet: configurable as all callbacks
export interface CommentSettings {}


export const DEFAULT_SETTINGS: Readonly<CommentSettings> = Object.freeze({});


function removeComments(parent: Node | null): void {
    if(!parent) return;

    // Collected first: not to remove from the live list iterated
    for(const child of [ ...readProperty<NodeListOf<ChildNode>>(parent, "childNodes") as NodeListOf<ChildNode> ]) {
        if(readProperty<number>(child, "nodeType") === COMMENT_NODE) {
            callMethod<void>(child, "remove");
        }
    }
}

function create(_settings: Partial<CommentSettings>): TransformCallback {
    return (_liveElement: Element, virtualElement: Element): void => {
        removeComments(virtualElement);
        // Children of the shadow root, not of its host
        removeComments(getVirtualShadowRoot(virtualElement));
    };
}


/**
 * Remove comments (e.g., notes, conditional comments, or markers of frameworks such as '<!--$-->').
 */
export default configurable<CommentSettings>(create);