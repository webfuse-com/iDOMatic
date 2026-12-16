const REGISTRY_KEY = /* @__PURE__ */ Symbol.for("IxDOM.registry");
const SHADOWING_TAGS = ["[object HTMLFormElement]", "[object HTMLDocument]", "[object Document]", "[object XMLDocument]"];
const hasOwnProperty = Object.prototype.hasOwnProperty;
const toStringTag = Object.prototype.toString;
const nativeDescriptors = /* @__PURE__ */ new WeakMap();
const clonedShadowRoots = /* @__PURE__ */ new WeakMap();
const cloneSources = /* @__PURE__ */ new WeakMap();
const liveCounterparts = /* @__PURE__ */ new WeakMap();
const ELEMENT_NODE = 1;
const TEXT_NODE = 3;
const DOCUMENT_NODE = 9;
const registry = globalThis[REGISTRY_KEY] ??= {
  closedShadowRoots: /* @__PURE__ */ new WeakMap(),
  isExposingClosedShadowRoots: false,
  eventListeners: /* @__PURE__ */ new WeakMap(),
  isExposingEventListeners: false
};
const openOrClosedShadowRoot = globalThis.chrome?.dom?.openOrClosedShadowRoot;
function getNativeDescriptor(node, property) {
  if (!SHADOWING_TAGS.includes(toStringTag.call(node))) return null;
  const prototype = Object.getPrototypeOf(node);
  if (!prototype) return null;
  let descriptors = nativeDescriptors.get(prototype);
  if (!descriptors) {
    descriptors = /* @__PURE__ */ new Map();
    nativeDescriptors.set(prototype, descriptors);
  }
  let descriptor = descriptors.get(property);
  if (descriptor === void 0) {
    descriptor = null;
    for (let current = prototype; current && !descriptor; current = Object.getPrototypeOf(current)) {
      descriptor = Object.getOwnPropertyDescriptor(current, property) ?? null;
    }
    descriptors.set(property, descriptor);
  }
  return descriptor;
}
function readProperty(node, property) {
  if (!hasOwnProperty.call(node, property)) return node[property];
  const descriptor = getNativeDescriptor(node, property);
  if (!descriptor) return node[property];
  return descriptor.get ? descriptor.get.call(node) : descriptor.value;
}
function callMethod(node, method, ...args) {
  if (!hasOwnProperty.call(node, method)) return node[method](...args);
  const descriptor = getNativeDescriptor(node, method);
  return (descriptor?.value ?? node[method]).apply(node, args);
}
function getTagName(element) {
  return readProperty(element, "tagName");
}
function getOwnerDocument(node) {
  return readProperty(node, "ownerDocument");
}
function getComputedStyleOf(element, pseudoElement) {
  const view = getOwnerDocument(element)?.defaultView ?? (typeof globalThis.getComputedStyle === "function" ? globalThis : null);
  return view ? view.getComputedStyle(element, pseudoElement) : null;
}
function getRegistry(node) {
  return getOwnerDocument(node)?.defaultView?.[REGISTRY_KEY] ?? registry;
}
function exposeClosedShadowRoots() {
  if (registry.isExposingClosedShadowRoots) return;
  registry.isExposingClosedShadowRoots = true;
  Element.prototype.attachShadow = new Proxy(Element.prototype.attachShadow, {
    apply(target, thisArg, args) {
      const shadowRoot = Reflect.apply(target, thisArg, args);
      if (shadowRoot.mode === "closed") {
        registry.closedShadowRoots.set(thisArg, shadowRoot);
      }
      return shadowRoot;
    }
  });
}
function getCapture(options) {
  return typeof options === "boolean" ? options : !!options?.capture;
}
function getCaptures(target, type, listener) {
  return registry.eventListeners.get(target)?.get(type)?.get(listener);
}
function recordListener(target, type, listener, capture, marker) {
  let listeners = registry.eventListeners.get(target);
  if (!listeners) {
    listeners = /* @__PURE__ */ new Map();
    registry.eventListeners.set(target, listeners);
  }
  let typeListeners = listeners.get(type);
  if (!typeListeners) {
    typeListeners = /* @__PURE__ */ new Map();
    listeners.set(type, typeListeners);
  }
  typeListeners.set(listener, (typeListeners.get(listener) ?? /* @__PURE__ */ new Map()).set(capture, marker));
}
function unrecordListener(target, type, listener, capture) {
  const typeListeners = registry.eventListeners.get(target)?.get(type);
  const captures = typeListeners?.get(listener);
  if (!captures) return;
  captures.delete(capture);
  if (!captures.size) {
    typeListeners?.delete(listener);
  }
  if (!typeListeners?.size) {
    registry.eventListeners.get(target)?.delete(type);
  }
}
function exposeEventListeners() {
  if (registry.isExposingEventListeners) return;
  registry.isExposingEventListeners = true;
  const addEventListener = EventTarget.prototype.addEventListener;
  const removeEventListener = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener = new Proxy(addEventListener, {
    apply(target, thisArg, args) {
      const [type, listener, options] = args;
      const capture = getCapture(options);
      const isAdded = !!listener && !!getCaptures(thisArg, type, listener)?.has(capture);
      Reflect.apply(target, thisArg, args);
      const signal = typeof options === "object" ? options?.signal : void 0;
      if (!listener || signal?.aborted || isAdded) return;
      const marker = typeof options === "object" && options?.once ? () => unrecordListener(thisArg, type, listener, capture) : null;
      recordListener(thisArg, type, listener, capture, marker);
      marker && Reflect.apply(addEventListener, thisArg, [type, marker, { capture, once: true, signal }]);
      signal && Reflect.apply(addEventListener, signal, [
        "abort",
        () => unrecordListener(thisArg, type, listener, capture),
        { once: true }
      ]);
    }
  });
  EventTarget.prototype.removeEventListener = new Proxy(removeEventListener, {
    apply(target, thisArg, args) {
      Reflect.apply(target, thisArg, args);
      const [type, listener, options] = args;
      if (!listener) return;
      const capture = getCapture(options);
      const marker = getCaptures(thisArg, type, listener)?.get(capture);
      unrecordListener(thisArg, type, listener, capture);
      marker && Reflect.apply(removeEventListener, thisArg, [type, marker, capture]);
    }
  });
}
function getEventTypes(element) {
  return new Set(getRegistry(element).eventListeners.get(element)?.keys() ?? []);
}
function getShadowRoot(element) {
  return readProperty(element, "shadowRoot") ?? getRegistry(element).closedShadowRoots.get(element) ?? element.openOrClosedShadowRoot ?? openOrClosedShadowRoot?.(element) ?? null;
}
function getCloneSource(clone) {
  return cloneSources.get(clone) ?? null;
}
function setLiveCounterpart(virtualElement, liveElement) {
  liveCounterparts.set(virtualElement, liveElement);
}
function getLiveCounterpart(virtualElement) {
  return liveCounterparts.get(virtualElement) ?? cloneSources.get(virtualElement) ?? null;
}
function getVirtualShadowRoot(virtualElement) {
  return getShadowRoot(virtualElement) ?? clonedShadowRoots.get(virtualElement) ?? null;
}
function cloneHost(node, targetDocument) {
  try {
    const clone = targetDocument.createElementNS(node.namespaceURI, node.localName);
    for (const attribute of node.attributes) {
      clone.setAttributeNode(targetDocument.importNode(attribute, true));
    }
    return clone;
  } catch {
    return targetDocument.importNode(node, false);
  }
}
function cloneWithShadow(node, targetDocument) {
  const shadow = getShadowRoot(node);
  const clone = shadow ? cloneHost(node, targetDocument) : targetDocument.importNode(node, false);
  cloneSources.set(clone, node);
  if (shadow) {
    let clonedShadow = null;
    try {
      clonedShadow = clone.attachShadow({
        mode: shadow.mode,
        serializable: true
      });
    } catch {
      clonedShadow = getShadowRoot(clone);
      clonedShadow?.replaceChildren();
    }
    if (clonedShadow) {
      clonedShadowRoots.set(clone, clonedShadow);
      for (const child of shadow.childNodes) {
        clonedShadow.appendChild(
          child.nodeType === ELEMENT_NODE ? cloneWithShadow(child, targetDocument) : targetDocument.importNode(child, true)
        );
      }
    }
  }
  for (const child of readProperty(node, "childNodes")) {
    if (child.nodeType === ELEMENT_NODE) {
      clone.appendChild(cloneWithShadow(child, targetDocument));
    } else {
      clone.appendChild(targetDocument.importNode(child, true));
    }
  }
  return clone;
}
export {
  DOCUMENT_NODE,
  ELEMENT_NODE,
  TEXT_NODE,
  callMethod,
  cloneWithShadow,
  exposeClosedShadowRoots,
  exposeEventListeners,
  getCloneSource,
  getComputedStyleOf,
  getEventTypes,
  getLiveCounterpart,
  getOwnerDocument,
  getShadowRoot,
  getTagName,
  getVirtualShadowRoot,
  readProperty,
  registry,
  setLiveCounterpart
};
