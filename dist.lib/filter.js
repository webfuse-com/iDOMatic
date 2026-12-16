import {
  callMethod,
  cloneWithShadow,
  getShadowRoot,
  getTagName,
  getVirtualShadowRoot,
  readProperty
} from "./util.dom.js";
import whitespace from "./filters/whitespace.js";
const DEFAULT_FILTERS = {
  whitespace: true
};
const DEFAULT_FILTER_OPTIONS = {
  crossFrame: true
};
const FRAME_TAG_NAMES = ["iframe", "frame"];
const FILTERS = {
  whitespace
};
function filterDOM(liveElement, virtualElement, callback, isInPlace, mutations, options) {
  const replacement = callback(liveElement, virtualElement);
  if (replacement !== void 0) return replacement;
  const tagName = getTagName(liveElement).toLowerCase();
  const frameDocument = options.crossFrame && FRAME_TAG_NAMES.includes(tagName) ? liveElement.contentDocument : null;
  if (frameDocument && readProperty(frameDocument, "documentElement")) {
    if (isInPlace) {
      filterWith(frameDocument, callback, { ...options, virtualDOM: frameDocument });
    } else {
      const filteredFrameRoot = filterWith(frameDocument, callback, { ...options, virtualDOM: void 0 });
      if (filteredFrameRoot) {
        mutations.push(() => virtualElement.appendChild(filteredFrameRoot));
      }
    }
    return void 0;
  }
  const pairs = [];
  const pairChildren = (liveParent, virtualParent) => {
    if (!liveParent || !virtualParent) return;
    let liveChild = readProperty(liveParent, "firstElementChild");
    let virtualChild = readProperty(virtualParent, "firstElementChild");
    while (liveChild && virtualChild && getTagName(liveChild) === getTagName(virtualChild)) {
      pairs.push([liveChild, virtualChild]);
      liveChild = readProperty(liveChild, "nextElementSibling");
      virtualChild = readProperty(virtualChild, "nextElementSibling");
    }
  };
  pairChildren(getShadowRoot(liveElement), getVirtualShadowRoot(virtualElement));
  pairChildren(liveElement, virtualElement);
  for (const [liveElement2, virtualElement2] of pairs) {
    const replacement2 = filterDOM(
      liveElement2,
      virtualElement2,
      callback,
      isInPlace,
      mutations,
      options
    );
    if (replacement2 === void 0) continue;
    mutations.push(replacement2 ? () => callMethod(virtualElement2, "replaceWith", replacement2) : () => callMethod(virtualElement2, "remove"));
  }
  return void 0;
}
function filterWith(dom, callback, options) {
  const { virtualDOM } = options;
  const getRoot = (node) => {
    return readProperty(node, "nodeType") === Node.DOCUMENT_NODE ? readProperty(node, "documentElement") : node;
  };
  const liveRoot = getRoot(dom);
  const virtualRoot = virtualDOM ? getRoot(virtualDOM) : cloneWithShadow(
    liveRoot,
    readProperty(document, "implementation").createHTMLDocument("")
  );
  const isInPlace = virtualRoot === liveRoot;
  const mutations = [];
  const replacement = filterDOM(
    liveRoot,
    virtualRoot,
    callback,
    isInPlace,
    mutations,
    options
  );
  for (const mutate of mutations) {
    mutate();
  }
  return replacement === void 0 ? virtualRoot : replacement;
}
function filter(dom, filters = {}, options = {}) {
  const effectiveFilters = {
    ...DEFAULT_FILTERS,
    ...filters ?? {}
  };
  const effectiveOptions = {
    ...DEFAULT_FILTER_OPTIONS,
    ...options ?? {}
  };
  const callbacks = Object.keys(FILTERS).filter((name) => effectiveFilters[name]).map((name) => FILTERS[name]);
  return filterWith(dom, (liveElement, virtualElement) => {
    for (const callback of callbacks) {
      const replacement = callback(liveElement, virtualElement);
      if (replacement !== void 0) return replacement;
    }
  }, effectiveOptions);
}
export {
  filter
};
