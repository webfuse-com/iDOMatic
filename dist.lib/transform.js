import {
  callMethod,
  cloneWithShadow,
  DOCUMENT_NODE,
  ELEMENT_NODE,
  getCloneSource,
  getOwnerDocument,
  getShadowRoot,
  getTagName,
  getVirtualShadowRoot,
  readProperty,
  setLiveCounterpart
} from "./util.dom.js";
const FRAME_TAG_NAMES = ["iframe", "frame"];
function isSameKind(a, b) {
  return readProperty(a, "localName") === readProperty(b, "localName") && readProperty(a, "namespaceURI") === readProperty(b, "namespaceURI");
}
function getLiveElementByPath(liveElement, virtualElement, virtualDescendant) {
  const path = [];
  for (let node = virtualDescendant; node !== virtualElement; ) {
    const parent = readProperty(node, "parentElement");
    path.unshift([...readProperty(parent, "children")].indexOf(node));
    node = parent;
  }
  let liveNode = liveElement;
  let virtualNode = virtualElement;
  for (const index of path) {
    liveNode = readProperty(liveNode, "children")[index] ?? null;
    virtualNode = readProperty(virtualNode, "children")[index];
    if (!liveNode || !isSameKind(liveNode, virtualNode)) return null;
  }
  return liveNode;
}
function getLiveReplacement(liveElement, virtualElement, replacement, walk) {
  if (isCreated(replacement, walk)) return liveElement;
  if (walk.isInPlace) return replacement;
  if (walk.isCloned) return getCloneSource(replacement) ?? liveElement;
  return getLiveElementByPath(liveElement, virtualElement, replacement) ?? liveElement;
}
function transformChildren(liveElement, virtualElement, walk) {
  for (const [liveChild, virtualChild] of getChildPairs(liveElement, virtualElement, walk)) {
    const childReplacement = transformDOM(liveChild, virtualChild, walk);
    if (childReplacement === void 0) continue;
    childReplacement ? callMethod(virtualChild, "replaceWith", childReplacement) : callMethod(virtualChild, "remove");
  }
}
function isCreated(element, walk) {
  return walk.isCloned ? !getCloneSource(element) : !callMethod(walk.virtualRoot, "contains", element);
}
function transformDOM(liveElement, virtualElement, walk) {
  if (walk.visited.has(virtualElement)) return void 0;
  walk.visited.add(virtualElement);
  setLiveCounterpart(virtualElement, liveElement);
  const { callbacks, options, isInPlace } = walk;
  const tagName = getTagName(liveElement).toLowerCase();
  const frameDocument = options.crossFrame && FRAME_TAG_NAMES.includes(tagName) ? liveElement.contentDocument : null;
  if (frameDocument && readProperty(frameDocument, "documentElement")) {
    if (isInPlace) {
      transformWith(frameDocument, callbacks, { ...options, virtualDOM: frameDocument });
    } else {
      const transformedFrameRoot = transformWith(frameDocument, callbacks, { ...options, virtualDOM: void 0 });
      if (transformedFrameRoot) {
        virtualElement.appendChild(transformedFrameRoot);
      }
    }
  } else {
    transformChildren(liveElement, virtualElement, walk);
  }
  for (const callback of callbacks) {
    const replacement = callback(liveElement, virtualElement);
    if (!walk.created.has(virtualElement)) {
      transformChildren(liveElement, virtualElement, walk);
    }
    if (replacement === void 0 || replacement === virtualElement) continue;
    if (replacement && readProperty(replacement, "nodeType") === ELEMENT_NODE) {
      const isReplacementCreated = isCreated(replacement, walk);
      if (isReplacementCreated && walk.created.has(virtualElement)) return replacement;
      isReplacementCreated && walk.created.add(replacement);
      const elementReplacement = transformDOM(
        getLiveReplacement(liveElement, virtualElement, replacement, walk),
        replacement,
        walk
      );
      return elementReplacement === void 0 ? replacement : elementReplacement;
    }
    return replacement;
  }
  return void 0;
}
function getChildPairs(liveElement, virtualElement, walk) {
  const pairs = [];
  const pairChildren = (liveParent, virtualParent) => {
    if (!virtualParent) return;
    let liveChild = liveParent && readProperty(liveParent, "firstElementChild");
    for (let virtualChild = readProperty(virtualParent, "firstElementChild"); virtualChild; virtualChild = readProperty(virtualChild, "nextElementSibling")) {
      const source = walk.isInPlace ? virtualChild : walk.isCloned ? getCloneSource(virtualChild) : null;
      if (source) {
        pairs.push([source, virtualChild]);
        continue;
      }
      if (walk.isCloned) {
        pairs.push([virtualChild, virtualChild]);
        continue;
      }
      if (!liveChild || !isSameKind(liveChild, virtualChild)) return;
      pairs.push([liveChild, virtualChild]);
      liveChild = readProperty(liveChild, "nextElementSibling");
    }
  };
  pairChildren(getShadowRoot(liveElement), getVirtualShadowRoot(virtualElement));
  pairChildren(liveElement, virtualElement);
  for (const [, virtualChild] of pairs) {
    if (walk.created.has(virtualElement) || walk.isCloned && !getCloneSource(virtualChild)) {
      walk.created.add(virtualChild);
    }
  }
  return pairs;
}
function transformWith(dom, callbacks, options) {
  const { virtualDOM } = options;
  const getRoot = (node) => {
    return readProperty(node, "nodeType") === DOCUMENT_NODE ? readProperty(node, "documentElement") : node;
  };
  const liveRoot = getRoot(dom);
  const virtualRoot = virtualDOM ? getRoot(virtualDOM) : cloneWithShadow(
    liveRoot,
    // Of the DOM's own implementation: no global document need exist (e.g., jsdom)
    readProperty(getOwnerDocument(liveRoot), "implementation").createHTMLDocument("")
  );
  const walk = {
    callbacks,
    options,
    isInPlace: virtualRoot === liveRoot,
    isCloned: !virtualDOM,
    virtualRoot,
    visited: /* @__PURE__ */ new WeakSet(),
    created: /* @__PURE__ */ new WeakSet()
  };
  const replacement = transformDOM(liveRoot, virtualRoot, walk);
  return replacement === void 0 ? virtualRoot : replacement;
}
export {
  transformWith
};
