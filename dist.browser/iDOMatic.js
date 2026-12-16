"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // src/filters/index.ts
  var filters_exports = {};
  __export(filters_exports, {
    attribute: () => attribute_default,
    comment: () => comment_default,
    defaultAttribute: () => defaultAttribute_default,
    element: () => element_default,
    emptyAttribute: () => emptyAttribute_default,
    emptyImage: () => emptyImage_default,
    emptyNode: () => emptyNode_default,
    implicitRole: () => implicitRole_default,
    redundantAria: () => redundantAria_default,
    whitespace: () => whitespace_default
  });

  // src/util.callback.ts
  function configurable(create20) {
    return Object.assign(create20({}), {
      withSettings: (settings = {}) => create20(settings)
    });
  }

  // src/util.dom.ts
  var REGISTRY_KEY = /* @__PURE__ */ Symbol.for("IxDOM.registry");
  var SHADOWING_TAGS = ["[object HTMLFormElement]", "[object HTMLDocument]", "[object Document]", "[object XMLDocument]"];
  var hasOwnProperty = Object.prototype.hasOwnProperty;
  var toStringTag = Object.prototype.toString;
  var nativeDescriptors = /* @__PURE__ */ new WeakMap();
  var clonedShadowRoots = /* @__PURE__ */ new WeakMap();
  var cloneSources = /* @__PURE__ */ new WeakMap();
  var liveCounterparts = /* @__PURE__ */ new WeakMap();
  var ELEMENT_NODE = 1;
  var TEXT_NODE = 3;
  var DOCUMENT_NODE = 9;
  var registry = globalThis[REGISTRY_KEY] ??= {
    closedShadowRoots: /* @__PURE__ */ new WeakMap(),
    isExposingClosedShadowRoots: false,
    eventListeners: /* @__PURE__ */ new WeakMap(),
    isExposingEventListeners: false
  };
  var openOrClosedShadowRoot = globalThis.chrome?.dom?.openOrClosedShadowRoot;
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

  // src/filters/attribute.ts
  var DEFAULT_SETTINGS = Object.freeze({
    attributeNames: Object.freeze([
      // Presentation
      "style",
      // Loading and security
      "blocking",
      "crossorigin",
      "decoding",
      "elementtiming",
      "fetchpriority",
      "integrity",
      "loading",
      "nonce",
      "referrerpolicy",
      // Frameworks
      "data-reactid",
      "data-reactroot",
      "ng-version",
      "x-cloak"
    ]),
    attributePatterns: Object.freeze([
      // Event handlers: code
      /^on/,
      // Frameworks: scoped styles, and debugging
      /^data-v-/,
      /^_ngcontent-/,
      /^_nghost-/,
      /^ng-reflect-/
    ])
  });
  function create(settings) {
    const attributeNames = (settings.attributeNames ?? DEFAULT_SETTINGS.attributeNames).map((name) => name.toLowerCase());
    const attributePatterns = settings.attributePatterns ?? DEFAULT_SETTINGS.attributePatterns;
    return (_liveElement, virtualElement) => {
      const removedAttributeNames = [...readProperty(virtualElement, "attributes")].map((attribute) => attribute.name).filter((name) => {
        const lowerCaseName = name.toLowerCase();
        return attributeNames.includes(lowerCaseName) || attributePatterns.some((pattern) => pattern.test(lowerCaseName));
      });
      for (const name of removedAttributeNames) {
        callMethod(virtualElement, "removeAttribute", name);
      }
    };
  }
  var attribute_default = configurable(create);

  // src/filters/comment.ts
  var COMMENT_NODE = 8;
  var DEFAULT_SETTINGS2 = Object.freeze({});
  function removeComments(parent) {
    if (!parent) return;
    for (const child of [...readProperty(parent, "childNodes")]) {
      if (readProperty(child, "nodeType") === COMMENT_NODE) {
        callMethod(child, "remove");
      }
    }
  }
  function create2(_settings) {
    return (_liveElement, virtualElement) => {
      removeComments(virtualElement);
      removeComments(getVirtualShadowRoot(virtualElement));
    };
  }
  var comment_default = configurable(create2);

  // src/filters/defaultAttribute.ts
  var HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
  var GLOBAL_KEY = "*";
  var TOKEN_SEPARATOR_PATTERN = /[ \t\n\f\r]+/;
  var JAVASCRIPT_TYPES = [
    "application/ecmascript",
    "application/javascript",
    "application/x-ecmascript",
    "application/x-javascript",
    "text/ecmascript",
    "text/javascript",
    "text/jscript",
    "text/x-ecmascript",
    "text/x-javascript"
  ];
  var DEFAULTS = {
    [GLOBAL_KEY]: {
      contenteditable: { values: ["inherit"] },
      draggable: { values: ["auto"] }
    },
    A: {
      target: { values: ["_self"] }
    },
    AREA: {
      shape: { values: ["rect"] },
      target: { values: ["_self"] }
    },
    BASE: {
      target: { values: ["_self"] }
    },
    BUTTON: {
      type: { values: ["submit"] }
    },
    CANVAS: {
      height: { values: ["150"] },
      width: { values: ["300"] }
    },
    COL: {
      span: { values: ["1"] }
    },
    COLGROUP: {
      span: { values: ["1"] }
    },
    FORM: {
      autocomplete: { values: ["on"] },
      enctype: { values: ["application/x-www-form-urlencoded"] },
      method: { values: ["get"] },
      target: { values: ["_self"] }
    },
    IFRAME: {
      loading: { values: ["eager"] }
    },
    IMG: {
      decoding: { values: ["auto"] },
      fetchpriority: { values: ["auto"] },
      loading: { values: ["eager"] }
    },
    INPUT: {
      type: { values: ["text"] }
    },
    LINK: {
      media: { values: ["all"] },
      // Of style sheets only: otherwise a hint of the resource's type
      type: { values: ["text/css"], applies: (element) => hasToken(element, "rel", "stylesheet") }
    },
    METER: {
      max: { values: ["1"] },
      min: { values: ["0"] }
    },
    OL: {
      // Reversed: counting down from the number of items instead
      start: { values: ["1"], applies: (element) => !hasAttribute(element, "reversed") },
      type: { values: ["1"] }
    },
    PROGRESS: {
      max: { values: ["1"] }
    },
    SCRIPT: {
      type: { values: JAVASCRIPT_TYPES }
    },
    SELECT: {
      // Multiple: four by default instead
      size: { values: ["1"], applies: (element) => !hasAttribute(element, "multiple") }
    },
    STYLE: {
      media: { values: ["all"] },
      type: { values: ["text/css"] }
    },
    TD: {
      colspan: { values: ["1"] },
      rowspan: { values: ["1"] }
    },
    TEXTAREA: {
      cols: { values: ["20"] },
      rows: { values: ["2"] },
      wrap: { values: ["soft"] }
    },
    TH: {
      colspan: { values: ["1"] },
      rowspan: { values: ["1"] },
      scope: { values: ["auto"] }
    },
    TRACK: {
      kind: { values: ["subtitles"] }
    }
  };
  var DEFAULT_SETTINGS3 = Object.freeze({});
  function hasAttribute(element, attributeName) {
    return callMethod(element, "hasAttribute", attributeName);
  }
  function hasToken(element, attributeName, token) {
    return (callMethod(element, "getAttribute", attributeName) ?? "").toLowerCase().split(TOKEN_SEPARATOR_PATTERN).includes(token);
  }
  function create3(_settings) {
    return (_liveElement, virtualElement) => {
      if (readProperty(virtualElement, "namespaceURI") !== HTML_NAMESPACE) return;
      const defaults = {
        ...DEFAULTS[GLOBAL_KEY],
        ...DEFAULTS[getTagName(virtualElement).toUpperCase()] ?? {}
      };
      for (const [attributeName, { values, applies }] of Object.entries(defaults)) {
        const value = callMethod(virtualElement, "getAttribute", attributeName);
        if (value === null || !values.includes(value.trim().toLowerCase())) continue;
        if (applies && !applies(virtualElement)) continue;
        callMethod(virtualElement, "removeAttribute", attributeName);
      }
    };
  }
  var defaultAttribute_default = configurable(create3);

  // src/filters/element.ts
  var SCRIPT_TAG_NAME = "SCRIPT";
  var LINK_TAG_NAME = "LINK";
  var TYPE_ATTRIBUTE_NAME = "type";
  var REL_ATTRIBUTE_NAME = "rel";
  var TOKEN_SEPARATOR_PATTERN2 = /[ \t\n\f\r]+/;
  var DEFAULT_SETTINGS4 = Object.freeze({
    tagNames: Object.freeze(["NOSCRIPT", "SCRIPT", "STYLE", "TEMPLATE"]),
    selectors: Object.freeze([]),
    preservedScriptTypes: Object.freeze(["application/ld+json"]),
    resourceLinkRelations: Object.freeze([
      "apple-touch-icon",
      "dns-prefetch",
      "icon",
      "manifest",
      "mask-icon",
      "modulepreload",
      "preconnect",
      "prefetch",
      "preload",
      "shortcut",
      "stylesheet"
    ])
  });
  function getAttributeTokens(element, attributeName) {
    return (callMethod(element, "getAttribute", attributeName) ?? "").toLowerCase().split(TOKEN_SEPARATOR_PATTERN2).filter(Boolean);
  }
  function create4(settings) {
    const tagNames = (settings.tagNames ?? DEFAULT_SETTINGS4.tagNames).map((tagName) => tagName.toUpperCase());
    const preservedScriptTypes = (settings.preservedScriptTypes ?? DEFAULT_SETTINGS4.preservedScriptTypes).map((type) => type.toLowerCase());
    const resourceLinkRelations = (settings.resourceLinkRelations ?? DEFAULT_SETTINGS4.resourceLinkRelations).map((relation) => relation.toLowerCase());
    const selector = (settings.selectors ?? DEFAULT_SETTINGS4.selectors).join(", ");
    return (_liveElement, virtualElement) => {
      if (selector && callMethod(virtualElement, "matches", selector)) return null;
      const tagName = getTagName(virtualElement).toUpperCase();
      if (tagName === LINK_TAG_NAME) {
        const relations = getAttributeTokens(virtualElement, REL_ATTRIBUTE_NAME);
        if (relations.length && relations.every((relation) => resourceLinkRelations.includes(relation))) return null;
        return;
      }
      if (!tagNames.includes(tagName)) return;
      if (tagName === SCRIPT_TAG_NAME && preservedScriptTypes.includes(getAttributeTokens(virtualElement, TYPE_ATTRIBUTE_NAME).join(" "))) return;
      return null;
    };
  }
  var element_default = configurable(create4);

  // src/filters/emptyAttribute.ts
  var EMPTY_VALUE_PATTERN = /^[ \t\n\f\r]*$/;
  var DATA_ATTRIBUTE_PREFIX = "data-";
  var DEFAULT_SETTINGS5 = Object.freeze({
    preservedAttributeNames: Object.freeze([
      // Boolean: by presence
      "allowfullscreen",
      "async",
      "autofocus",
      "autoplay",
      "checked",
      "controls",
      "default",
      "defer",
      "disabled",
      "formnovalidate",
      "hidden",
      "inert",
      "ismap",
      "itemscope",
      "loop",
      "multiple",
      "muted",
      "nomodule",
      "novalidate",
      "open",
      "playsinline",
      "readonly",
      "required",
      "reversed",
      "selected",
      "shadowrootclonable",
      "shadowrootdelegatesfocus",
      "shadowrootserializable",
      // Enumerated: the empty value a state of its own (e.g., 'contenteditable=""' as editable)
      "contenteditable",
      "popover",
      "spellcheck",
      "translate",
      // The empty value itself (e.g., 'alt=""' as decorative, 'href=""' as a link, 'lang=""' as unknown)
      "alt",
      "download",
      "href",
      "lang",
      "srcdoc",
      "value"
    ]),
    dataAttributes: true
  });
  function create5(settings) {
    const preservedAttributeNames = (settings.preservedAttributeNames ?? DEFAULT_SETTINGS5.preservedAttributeNames).map((name) => name.toLowerCase());
    const dataAttributes = settings.dataAttributes ?? DEFAULT_SETTINGS5.dataAttributes;
    return (_liveElement, virtualElement) => {
      const emptyAttributeNames = [...readProperty(virtualElement, "attributes")].filter((attribute) => EMPTY_VALUE_PATTERN.test(attribute.value)).map((attribute) => attribute.name).filter((name) => {
        const lowerCaseName = name.toLowerCase();
        return !preservedAttributeNames.includes(lowerCaseName) && !(dataAttributes && lowerCaseName.startsWith(DATA_ATTRIBUTE_PREFIX));
      });
      for (const name of emptyAttributeNames) {
        callMethod(virtualElement, "removeAttribute", name);
      }
    };
  }
  var emptyAttribute_default = configurable(create5);

  // src/util.url.ts
  var URL_ATTRIBUTE_NAMES = ["action", "cite", "formaction", "href", "poster", "src", "xlink:href"];
  var OBJECT_TAG_NAME = "OBJECT";
  var OBJECT_URL_ATTRIBUTE_NAME = "data";
  var SRCSET_ATTRIBUTE_NAME = "srcset";
  var PING_ATTRIBUTE_NAME = "ping";
  var SRCSET_SEPARATOR_PATTERN = /^[\s,]*/;
  var NON_WHITESPACE_PATTERN = /^\S+/;
  var TRAILING_COMMAS_PATTERN = /,+$/;
  var TOKEN_SEPARATOR_PATTERN3 = /(\s+)/;
  var DATA_URL_PATTERN = /^\s*data:/i;
  function rewriteSrcset(value, rewrite) {
    let result = "";
    let index = 0;
    while (index < value.length) {
      const separator = SRCSET_SEPARATOR_PATTERN.exec(value.slice(index))?.[0] ?? "";
      result += separator;
      index += separator.length;
      if (index >= value.length) break;
      let url = NON_WHITESPACE_PATTERN.exec(value.slice(index))?.[0] ?? "";
      index += url.length;
      const trailingCommas = TRAILING_COMMAS_PATTERN.exec(url)?.[0] ?? "";
      url = url.slice(0, url.length - trailingCommas.length);
      result += rewrite(url) + trailingCommas;
      if (trailingCommas) continue;
      let depth = 0;
      let end = index;
      for (; end < value.length; end++) {
        const char = value[end];
        if (char === "(") depth++;
        if (char === ")") depth = Math.max(0, depth - 1);
        if (char === "," && !depth) break;
      }
      result += value.slice(index, end);
      index = end;
    }
    return result;
  }
  function rewriteTokens(value, rewrite) {
    return value.split(TOKEN_SEPARATOR_PATTERN3).map((part) => part.trim() ? rewrite(part) : part).join("");
  }
  function getSrcsetURLs(value) {
    const urls = [];
    rewriteSrcset(value, (url) => {
      urls.push(url);
      return url;
    });
    return urls;
  }
  function isDataURL(url) {
    return DATA_URL_PATTERN.test(url);
  }
  function rewriteURLAttributes(element, rewrite) {
    const rewrites = [
      ...URL_ATTRIBUTE_NAMES.concat(getTagName(element).toUpperCase() === OBJECT_TAG_NAME ? [OBJECT_URL_ATTRIBUTE_NAME] : []).map((name) => [
        name,
        (value, rewrite2) => rewrite2(value)
      ]),
      [SRCSET_ATTRIBUTE_NAME, rewriteSrcset],
      [PING_ATTRIBUTE_NAME, rewriteTokens]
    ];
    for (const [attributeName, rewriteValue] of rewrites) {
      const value = callMethod(element, "getAttribute", attributeName);
      if (value === null) continue;
      const rewrittenValue = rewriteValue(value, rewrite);
      if (rewrittenValue !== value) {
        callMethod(element, "setAttribute", attributeName, rewrittenValue);
      }
    }
  }

  // src/filters/emptyImage.ts
  var HTML_NAMESPACE2 = "http://www.w3.org/1999/xhtml";
  var IMAGE_TAG_NAME = "IMG";
  var PICTURE_TAG_NAME = "PICTURE";
  var PICTURE_SOURCE_SELECTOR = "source[srcset]";
  var DEFAULT_SETTINGS6 = Object.freeze({
    labelAttributeNames: Object.freeze(["alt", "aria-label", "aria-labelledby", "title"]),
    pixelSize: 1
  });
  function hasValue(element, attributeName) {
    return !!callMethod(element, "getAttribute", attributeName)?.trim();
  }
  function isTelling(url) {
    return !!url.trim() && !isDataURL(url);
  }
  function hasTellingSrcset(element) {
    return getSrcsetURLs(callMethod(element, "getAttribute", "srcset") ?? "").some(isTelling);
  }
  function hasSource(image) {
    if (isTelling(callMethod(image, "getAttribute", "src") ?? "") || hasTellingSrcset(image)) return true;
    const parent = readProperty(image, "parentElement") ?? null;
    if (!parent || getTagName(parent).toUpperCase() !== PICTURE_TAG_NAME) return false;
    return [...callMethod(parent, "querySelectorAll", PICTURE_SOURCE_SELECTOR)].some(hasTellingSrcset);
  }
  function isWithin(width, height, pixelSize) {
    return width > 0 && height > 0 && width <= pixelSize && height <= pixelSize;
  }
  function isPixel(virtualImage, liveImage, pixelSize) {
    const getAttributeSize = (attributeName) => parseFloat(callMethod(virtualImage, "getAttribute", attributeName) ?? "");
    if (isWithin(getAttributeSize("width"), getAttributeSize("height"), pixelSize)) return true;
    if (getTagName(liveImage).toUpperCase() !== IMAGE_TAG_NAME) return false;
    if (isWithin(readProperty(liveImage, "naturalWidth") ?? 0, readProperty(liveImage, "naturalHeight") ?? 0, pixelSize)) return true;
    const style = getComputedStyleOf(liveImage);
    return !!style && isWithin(parseFloat(style.width), parseFloat(style.height), pixelSize);
  }
  function create6(settings) {
    const labelAttributeNames = settings.labelAttributeNames ?? DEFAULT_SETTINGS6.labelAttributeNames;
    const pixelSize = settings.pixelSize ?? DEFAULT_SETTINGS6.pixelSize;
    return (liveElement, virtualElement) => {
      if (readProperty(virtualElement, "namespaceURI") !== HTML_NAMESPACE2) return;
      if (getTagName(virtualElement).toUpperCase() !== IMAGE_TAG_NAME) return;
      if (hasSource(virtualElement) && !isPixel(virtualElement, liveElement, pixelSize)) return;
      if (labelAttributeNames.some((attributeName) => hasValue(virtualElement, attributeName))) return;
      return null;
    };
  }
  var emptyImage_default = configurable(create6);

  // src/filters/emptyNode.ts
  var HTML_NAMESPACE3 = "http://www.w3.org/1999/xhtml";
  var INLINE_DISPLAY_PATTERN = /^(inline|contents)$/;
  var WHITESPACE_PATTERN = /^[ \t\n\f\r]+$/;
  var SPACE = " ";
  var EMPTY = 0;
  var WHITESPACE = 1;
  var CONTENT = 2;
  var DEFAULT_SETTINGS7 = Object.freeze({
    preservedTagNames: Object.freeze([
      // Void
      "AREA",
      "BASE",
      "BR",
      "COL",
      "EMBED",
      "HR",
      "IMG",
      "INPUT",
      "LINK",
      "META",
      "PARAM",
      "SOURCE",
      "TRACK",
      "WBR",
      // Structure
      "BODY",
      "COLGROUP",
      "HEAD",
      "HTML",
      "TD",
      "TH",
      "TR",
      // Content of their own, or a placeholder
      "AUDIO",
      "CANVAS",
      "FRAME",
      "IFRAME",
      "OBJECT",
      "OPTION",
      "SLOT",
      "TEMPLATE",
      "TEXTAREA",
      "VIDEO"
    ])
  });
  function removeEmptyTexts(parent) {
    if (!parent) return;
    for (const child of [...readProperty(parent, "childNodes")]) {
      if (readProperty(child, "nodeType") === TEXT_NODE && !child.nodeValue) {
        callMethod(child, "remove");
      }
    }
  }
  function getContent(element, preservedTagNames) {
    if (readProperty(element, "namespaceURI") !== HTML_NAMESPACE3) return CONTENT;
    if (preservedTagNames.includes(getTagName(element).toUpperCase())) return CONTENT;
    if (callMethod(element, "hasAttributes")) return CONTENT;
    if (getVirtualShadowRoot(element)) return CONTENT;
    let content = EMPTY;
    for (const child of readProperty(element, "childNodes")) {
      const nodeType = readProperty(child, "nodeType");
      if (nodeType === TEXT_NODE) {
        if (!child.nodeValue) continue;
        if (!WHITESPACE_PATTERN.test(child.nodeValue)) return CONTENT;
        content = WHITESPACE;
        continue;
      }
      if (nodeType !== ELEMENT_NODE) return CONTENT;
      content = Math.max(content, getContent(child, preservedTagNames));
      if (content === CONTENT) return CONTENT;
    }
    return content;
  }
  function create7(settings) {
    const preservedTagNames = (settings.preservedTagNames ?? DEFAULT_SETTINGS7.preservedTagNames).map((tagName) => tagName.toUpperCase());
    return (liveElement, virtualElement) => {
      removeEmptyTexts(virtualElement);
      removeEmptyTexts(getVirtualShadowRoot(virtualElement));
      const content = getContent(virtualElement, preservedTagNames);
      if (content === CONTENT) return;
      if (content === EMPTY) return null;
      const display = getComputedStyleOf(liveElement)?.display;
      if (!display) return;
      return INLINE_DISPLAY_PATTERN.test(display) ? callMethod(getOwnerDocument(virtualElement), "createTextNode", SPACE) : null;
    };
  }
  var emptyNode_default = configurable(create7);

  // src/filters/implicitRole.ts
  var ROLE_ATTRIBUTE_NAME = "role";
  var TOKEN_SEPARATOR_PATTERN4 = /[ \t\n\f\r]+/;
  var HTML_NAMESPACE4 = "http://www.w3.org/1999/xhtml";
  var SECTIONING_SELECTOR = [
    "article",
    "aside",
    "main",
    "nav",
    "section",
    '[role~="article"]',
    '[role~="complementary"]',
    '[role~="main"]',
    '[role~="navigation"]',
    '[role~="region"]'
  ].join(", ");
  var LIST_SELECTOR = "ol, ul, menu";
  var GRID_SELECTOR = '[role~="grid"], [role~="treegrid"]';
  var NAME_ATTRIBUTE_NAMES = ["aria-label", "aria-labelledby", "title"];
  var INPUT_ROLES = {
    button: "button",
    checkbox: "checkbox",
    email: "textbox",
    image: "button",
    number: "spinbutton",
    radio: "radio",
    range: "slider",
    reset: "button",
    search: "searchbox",
    submit: "button",
    tel: "textbox",
    text: "textbox",
    url: "textbox"
  };
  var INPUT_TYPES = [
    "button",
    "checkbox",
    "color",
    "date",
    "datetime-local",
    "email",
    "file",
    "hidden",
    "image",
    "month",
    "number",
    "password",
    "radio",
    "range",
    "reset",
    "search",
    "submit",
    "tel",
    "text",
    "time",
    "url",
    "week"
  ];
  var LIST_INPUT_TYPES = ["email", "search", "tel", "text", "url"];
  var TAG_ROLES = {
    ADDRESS: "group",
    ARTICLE: "article",
    ASIDE: "complementary",
    BLOCKQUOTE: "blockquote",
    BUTTON: "button",
    CAPTION: "caption",
    CODE: "code",
    DATALIST: "listbox",
    DD: "definition",
    DEL: "deletion",
    DETAILS: "group",
    DFN: "term",
    DIALOG: "dialog",
    DIV: "generic",
    DT: "term",
    EM: "emphasis",
    FIELDSET: "group",
    FIGURE: "figure",
    H1: "heading",
    H2: "heading",
    H3: "heading",
    H4: "heading",
    H5: "heading",
    H6: "heading",
    HGROUP: "group",
    HR: "separator",
    INS: "insertion",
    MAIN: "main",
    MARK: "mark",
    MENU: "list",
    METER: "meter",
    NAV: "navigation",
    OL: "list",
    OPTGROUP: "group",
    OPTION: "option",
    OUTPUT: "status",
    P: "paragraph",
    PROGRESS: "progressbar",
    SEARCH: "search",
    SPAN: "generic",
    STRONG: "strong",
    SUB: "subscript",
    SUP: "superscript",
    TABLE: "table",
    TBODY: "rowgroup",
    TEXTAREA: "textbox",
    TFOOT: "rowgroup",
    THEAD: "rowgroup",
    TIME: "time",
    TR: "row",
    UL: "list"
  };
  var DEFAULT_SETTINGS8 = Object.freeze({});
  function getAttribute(element, attributeName) {
    return callMethod(element, "getAttribute", attributeName);
  }
  function hasAttribute2(element, attributeName) {
    return callMethod(element, "hasAttribute", attributeName);
  }
  function isNamed(element) {
    return NAME_ATTRIBUTE_NAMES.some((name) => !!getAttribute(element, name)?.trim());
  }
  function getParent(element) {
    return readProperty(element, "parentElement") ?? null;
  }
  function closest(element, selector) {
    const parent = getParent(element);
    return parent && callMethod(parent, "closest", selector);
  }
  function getInputRole(element) {
    const attributeType = (getAttribute(element, "type") ?? "").trim().toLowerCase();
    const type = INPUT_TYPES.includes(attributeType) ? attributeType : "text";
    if (LIST_INPUT_TYPES.includes(type) && hasAttribute2(element, "list")) return "combobox";
    return INPUT_ROLES[type] ?? null;
  }
  function getImplicitRoles(element) {
    const tagName = getTagName(element).toUpperCase();
    switch (tagName) {
      case "A":
      case "AREA":
        return hasAttribute2(element, "href") ? ["link"] : tagName === "A" ? ["generic"] : [];
      case "IMG":
        return getAttribute(element, "alt") === "" ? ["presentation", "none"] : ["img"];
      case "INPUT": {
        const role = getInputRole(element);
        return role ? [role] : [];
      }
      case "SELECT": {
        const size = parseInt(getAttribute(element, "size") ?? "", 10);
        return hasAttribute2(element, "multiple") || size > 1 ? ["listbox"] : ["combobox"];
      }
      case "HEADER":
        return closest(element, SECTIONING_SELECTOR) ? ["generic"] : ["banner"];
      case "FOOTER":
        return closest(element, SECTIONING_SELECTOR) ? ["generic"] : ["contentinfo"];
      case "LI": {
        const parent = getParent(element);
        return parent && callMethod(parent, "matches", LIST_SELECTOR) ? ["listitem"] : ["generic"];
      }
      case "TD":
        return closest(element, GRID_SELECTOR) ? ["gridcell"] : ["cell"];
      case "TH": {
        const scope = (getAttribute(element, "scope") ?? "").trim().toLowerCase();
        return scope === "col" ? ["columnheader"] : scope === "row" ? ["rowheader"] : [];
      }
      case "SECTION":
        return isNamed(element) ? ["region"] : ["generic"];
      case "FORM":
        return isNamed(element) ? ["form"] : [];
      default:
        return TAG_ROLES[tagName] ? [TAG_ROLES[tagName]] : [];
    }
  }
  function create8(_settings) {
    return (liveElement, virtualElement) => {
      const role = getAttribute(virtualElement, ROLE_ATTRIBUTE_NAME);
      if (role === null) return;
      if (readProperty(virtualElement, "namespaceURI") !== HTML_NAMESPACE4) return;
      const firstRole = role.trim().toLowerCase().split(TOKEN_SEPARATOR_PATTERN4)[0];
      if (!firstRole || !getImplicitRoles(liveElement).includes(firstRole)) return;
      callMethod(virtualElement, "removeAttribute", ROLE_ATTRIBUTE_NAME);
    };
  }
  var implicitRole_default = configurable(create8);

  // src/filters/redundantAria.ts
  var HTML_NAMESPACE5 = "http://www.w3.org/1999/xhtml";
  var WHITESPACE_PATTERN2 = /[ \t\n\f\r]+/g;
  var HEADING_PATTERN = /^H([1-6])$/;
  var DEFAULT_VALUES = {
    "aria-autocomplete": "none",
    "aria-busy": "false",
    "aria-current": "false",
    "aria-disabled": "false",
    "aria-haspopup": "false",
    "aria-hidden": "false",
    "aria-invalid": "false",
    "aria-modal": "false",
    "aria-multiline": "false",
    "aria-multiselectable": "false",
    "aria-readonly": "false",
    "aria-required": "false",
    "aria-sort": "none"
  };
  var NATIVE_STATES = [
    ["aria-disabled", "disabled", ["BUTTON", "FIELDSET", "INPUT", "OPTGROUP", "OPTION", "SELECT", "TEXTAREA"]],
    ["aria-hidden", "hidden", ["*"]],
    ["aria-multiselectable", "multiple", ["SELECT"]],
    ["aria-readonly", "readonly", ["INPUT", "TEXTAREA"]],
    ["aria-required", "required", ["INPUT", "SELECT", "TEXTAREA"]]
  ];
  var TRUE_VALUE = "true";
  var MIXED_VALUE = "mixed";
  var CHECKABLE_INPUT_TYPES = ["checkbox", "radio"];
  var DEFAULT_SETTINGS9 = Object.freeze({});
  function getAttribute2(element, attributeName) {
    return callMethod(element, "getAttribute", attributeName);
  }
  function normalize(value) {
    return (value ?? "").replace(WHITESPACE_PATTERN2, " ").trim();
  }
  function getValue(element, attributeName) {
    return normalize(getAttribute2(element, attributeName)).toLowerCase();
  }
  function getRedundantAttributeNames(element) {
    const redundant = [];
    const isHTML = readProperty(element, "namespaceURI") === HTML_NAMESPACE5;
    const tagName = getTagName(element).toUpperCase();
    for (const [attributeName, defaultValue] of Object.entries(DEFAULT_VALUES)) {
      if (getValue(element, attributeName) === defaultValue) {
        redundant.push(attributeName);
      }
    }
    if (!isHTML) return redundant;
    for (const [attributeName, nativeAttributeName, tagNames] of NATIVE_STATES) {
      if ((tagNames.includes("*") || tagNames.includes(tagName)) && getValue(element, attributeName) === TRUE_VALUE && callMethod(element, "hasAttribute", nativeAttributeName)) {
        redundant.push(attributeName);
      }
    }
    if (tagName === "INPUT" && CHECKABLE_INPUT_TYPES.includes(getValue(element, "type")) && getAttribute2(element, "aria-checked") !== null && getValue(element, "aria-checked") !== MIXED_VALUE) {
      redundant.push("aria-checked");
    }
    if (tagName === "OPTION" && getAttribute2(element, "aria-selected") !== null) {
      redundant.push("aria-selected");
    }
    const headingLevel = HEADING_PATTERN.exec(tagName)?.[1];
    if (headingLevel && getValue(element, "aria-level") === headingLevel) {
      redundant.push("aria-level");
    }
    const placeholder = getAttribute2(element, "placeholder");
    if (placeholder !== null && normalize(getAttribute2(element, "aria-placeholder")) === normalize(placeholder)) {
      redundant.push("aria-placeholder");
    }
    if (tagName === "IMG" && getAttribute2(element, "alt") !== null) {
      const alt = normalize(getAttribute2(element, "alt"));
      if (alt && normalize(getAttribute2(element, "aria-label")) === alt) {
        redundant.push("aria-label");
      }
    }
    return redundant;
  }
  function getContentText(node) {
    let text = "";
    for (const child of readProperty(node, "childNodes")) {
      const nodeType = readProperty(child, "nodeType");
      if (nodeType === TEXT_NODE) {
        text += child.nodeValue ?? "";
      } else if (nodeType === ELEMENT_NODE) {
        text += getTagName(child).toUpperCase() === "IMG" ? ` ${getAttribute2(child, "alt") ?? ""} ` : getContentText(child);
      }
    }
    return text;
  }
  function getRepeatedNameAttributeNames(element) {
    const text = normalize(getContentText(element));
    if (!text) return [];
    return ["aria-label", "title"].filter((attributeName) => normalize(getAttribute2(element, attributeName)) === text);
  }
  function create9(_settings) {
    return (_liveElement, virtualElement) => {
      const attributeNames = /* @__PURE__ */ new Set([
        ...getRedundantAttributeNames(virtualElement),
        ...getRepeatedNameAttributeNames(virtualElement)
      ]);
      for (const attributeName of attributeNames) {
        callMethod(virtualElement, "removeAttribute", attributeName);
      }
    };
  }
  var redundantAria_default = configurable(create9);

  // src/filters/whitespace.ts
  var RAW_TEXT_TAG_NAMES = ["IFRAME", "NOSCRIPT", "SCRIPT", "STYLE", "TEXTAREA", "TITLE"];
  var WHITESPACE_PATTERN3 = /[ \t\n\f\r]+/g;
  var SPACE_PATTERN = /[ \t\f\r]+/g;
  var SPACES_AROUND_BREAK_PATTERN = / ?\n ?/g;
  var LEADING_SPACE_PATTERN = /^ /;
  var INLINE = "inline";
  var NONE = "none";
  var LINE_EDGE = "line-edge";
  var IN_BETWEEN = "in-between";
  var NONE_DISPLAY = "none";
  var CONTENTS_DISPLAY = "contents";
  var INLINE_DISPLAY_PREFIX = "inline";
  var INLINE_DISPLAYS = ["inline", CONTENTS_DISPLAY];
  var LINE_BREAK_TAG_NAMES = ["BR"];
  var REPLACED_TAG_NAMES = [
    "AUDIO",
    "CANVAS",
    "EMBED",
    "IFRAME",
    "IMG",
    "INPUT",
    "MATH",
    "OBJECT",
    "SELECT",
    "SVG",
    "TEXTAREA",
    "VIDEO",
    "WBR"
  ];
  var TRAILING_SPACE_PATTERN = / $/;
  var COLLAPSE = "collapse";
  var PRESERVE_BREAKS = "preserve-breaks";
  var LEGACY_COLLAPSE_KEYWORDS = {
    normal: COLLAPSE,
    nowrap: COLLAPSE,
    "pre-line": PRESERVE_BREAKS
  };
  function getCollapse(style) {
    const collapse = style.whiteSpaceCollapse;
    if (collapse) return collapse;
    return LEGACY_COLLAPSE_KEYWORDS[style.whiteSpace] ?? style.whiteSpace;
  }
  function collapseText(text, collapse) {
    return collapse === PRESERVE_BREAKS ? text.replace(SPACE_PATTERN, " ").replace(SPACES_AROUND_BREAK_PATTERN, "\n") : text.replace(WHITESPACE_PATTERN3, " ");
  }
  function isBlockContainer(style) {
    return !INLINE_DISPLAYS.includes(style.display) && style.display !== NONE_DISPLAY;
  }
  function getFlow(element, collapse) {
    const liveElement = getLiveCounterpart(element);
    const style = liveElement && getComputedStyleOf(liveElement);
    if (!style?.display) return IN_BETWEEN;
    if (style.display === NONE_DISPLAY) return NONE;
    const tagName = getTagName(element).toUpperCase();
    if (LINE_BREAK_TAG_NAMES.includes(tagName)) return LINE_EDGE;
    if (!style.display.startsWith(INLINE_DISPLAY_PREFIX) && style.display !== CONTENTS_DISPLAY) return LINE_EDGE;
    if (!INLINE_DISPLAYS.includes(style.display) || REPLACED_TAG_NAMES.includes(tagName) || getCollapse(style) !== collapse) return IN_BETWEEN;
    return INLINE;
  }
  function endLine(run) {
    const text = run.lastText?.nodeValue ?? "";
    if (run.lastText && TRAILING_SPACE_PATTERN.test(text)) {
      run.lastText.nodeValue = text.replace(TRAILING_SPACE_PATTERN, "");
    }
    run.lastText = null;
    run.isAfterSpace = true;
  }
  function collapseRun(parent, collapse, run) {
    for (const child of readProperty(parent, "childNodes")) {
      const nodeType = readProperty(child, "nodeType");
      if (nodeType === ELEMENT_NODE) {
        const flow = getFlow(child, collapse);
        if (flow === INLINE) {
          collapseRun(child, collapse, run);
        } else if (flow === LINE_EDGE) {
          endLine(run);
        } else if (flow === IN_BETWEEN) {
          run.isAfterSpace = false;
          run.lastText = null;
        }
        continue;
      }
      if (nodeType !== TEXT_NODE) continue;
      let text = collapseText(child.nodeValue ?? "", collapse);
      if (run.isAfterSpace) {
        text = text.replace(LEADING_SPACE_PATTERN, "");
      }
      if (text) {
        run.isAfterSpace = text.endsWith(" ");
        run.lastText = child;
      }
      if (text !== child.nodeValue) {
        child.nodeValue = text;
      }
    }
  }
  function whitespace_default(liveElement, virtualElement) {
    if (RAW_TEXT_TAG_NAMES.includes(getTagName(liveElement).toUpperCase())) return;
    const style = getComputedStyleOf(liveElement);
    if (!style) return;
    const collapse = getCollapse(style);
    if (collapse !== COLLAPSE && collapse !== PRESERVE_BREAKS) return;
    const isBlock = isBlockContainer(style);
    for (const root of [virtualElement, getVirtualShadowRoot(virtualElement)]) {
      if (!root) continue;
      const run = { isAfterSpace: isBlock, lastText: null };
      collapseRun(root, collapse, run);
      isBlock && endLine(run);
    }
  }

  // src/normalizers/index.ts
  var normalizers_exports = {};
  __export(normalizers_exports, {
    clickSignal: () => clickSignal_default,
    dataURL: () => dataURL_default,
    formState: () => formState_default,
    generatedText: () => generatedText_default,
    iconClass: () => iconClass_default,
    imageSource: () => imageSource_default,
    svg: () => svg_default,
    textLabelAttribute: () => textLabelAttribute_default,
    url: () => url_default,
    wrapper: () => wrapper_default
  });

  // src/normalizers/util.ts
  var LABELLEDBY_ATTRIBUTE_NAME = "aria-labelledby";
  var LABELLEDBY_PROPERTY_NAME = "ariaLabelledByElements";
  var NON_RENDERED_TAG_NAMES = ["HEAD", "LINK", "META", "NOSCRIPT", "SCRIPT", "STYLE", "TEMPLATE", "TITLE"];
  var ID_SEPARATOR_PATTERN = /\s+/;
  var SELECTOR_ESCAPE_PATTERN = /["\\]/g;
  var CONTENT_STRING_PATTERN = /"((?:[^"\\]|\\.)*)"/g;
  var CSS_ESCAPE_PATTERN = /\\([0-9a-fA-F]{1,6}) ?|\\(.)/g;
  var ALT_TEXT_DELIMITER = "/";
  var ICON_GLYPH_PATTERN = /[\uE000-\uF8FF\u{F0000}-\u{FFFFD}\u{100000}-\u{10FFFD}]/gu;
  var PSEUDO_ELEMENTS = ["::before", "::after"];
  var IMAGE_TAG_NAME2 = "IMG";
  var ALT_ATTRIBUTE_NAME = "alt";
  var VOID_TAG_NAMES = [
    "AREA",
    "BASE",
    "BR",
    "COL",
    "EMBED",
    "HR",
    "IMG",
    "INPUT",
    "LINK",
    "META",
    "PARAM",
    "SOURCE",
    "TRACK",
    "WBR"
  ];
  var DEFAULT_LABEL_ATTRIBUTE_NAMES = Object.freeze([
    "aria-labelledby",
    "aria-label",
    "title"
  ]);
  function hasTagName(element, tagNames) {
    return tagNames.includes(getTagName(element).toUpperCase());
  }
  function getAttributeText(element, attributeName) {
    return (callMethod(element, "getAttribute", attributeName) ?? "").trim();
  }
  function hasRenderedText(node, labelAttributeNames) {
    for (const child of readProperty(node, "childNodes")) {
      const nodeType = readProperty(child, "nodeType");
      if (nodeType === TEXT_NODE) {
        if ((child.nodeValue ?? "").trim()) return true;
        continue;
      }
      if (nodeType !== ELEMENT_NODE) continue;
      if (hasTagName(child, NON_RENDERED_TAG_NAMES)) continue;
      if (labelAttributeNames.some((name) => !!getAttributeText(child, name.toLowerCase()))) return true;
      if (hasRenderedText(child, labelAttributeNames)) return true;
    }
    return false;
  }
  function hasTextContent(element, labelAttributeNames) {
    return hasRenderedText(element, labelAttributeNames) || [...callMethod(element, "getElementsByTagName", IMAGE_TAG_NAME2.toLowerCase())].some((image) => !!getAttributeText(image, ALT_ATTRIBUTE_NAME));
  }
  function getStringsText(value) {
    return [...value.matchAll(CONTENT_STRING_PATTERN)].map((match) => match[1].replace(CSS_ESCAPE_PATTERN, (_, hex, char) => {
      return hex !== void 0 ? String.fromCodePoint(parseInt(hex, 16)) : char;
    })).join("");
  }
  function hasStringsOnly(value) {
    return !value.replace(CONTENT_STRING_PATTERN, "").trim();
  }
  function getAltTextDelimiterIndex(value) {
    let isInString = false;
    for (let i = 0; i < value.length; i++) {
      const char = value[i];
      if (char === "\\") {
        i++;
        continue;
      }
      if (char === '"') isInString = !isInString;
      if (!isInString && char === ALT_TEXT_DELIMITER) return i;
    }
    return -1;
  }
  function getGeneratedContent(element, pseudoElement) {
    const value = getComputedStyleOf(element, pseudoElement)?.content ?? "";
    const delimiterIndex = getAltTextDelimiterIndex(value);
    if (delimiterIndex < 0) {
      return {
        text: getStringsText(value),
        isComplete: hasStringsOnly(value),
        alt: null
      };
    }
    const contentValue = value.slice(0, delimiterIndex);
    return {
      text: getStringsText(contentValue),
      isComplete: hasStringsOnly(contentValue),
      alt: getStringsText(value.slice(delimiterIndex + ALT_TEXT_DELIMITER.length))
    };
  }
  function createImage(element, alt) {
    const image = callMethod(getOwnerDocument(element), "createElement", IMAGE_TAG_NAME2.toLowerCase());
    if (alt) {
      callMethod(image, "setAttribute", ALT_ATTRIBUTE_NAME, alt);
    }
    return image;
  }
  function getText(element) {
    return (readProperty(element, "textContent") ?? "").trim();
  }
  function getReflectedText(element) {
    const references = readProperty(element, LABELLEDBY_PROPERTY_NAME) ?? [];
    return references.map(getText).filter(Boolean).join(" ");
  }
  function getReferencedText(element, id) {
    const selector = `[id="${id.replace(SELECTOR_ESCAPE_PATTERN, "\\$&")}"]`;
    const scopes = [callMethod(element, "getRootNode"), getOwnerDocument(element)];
    for (const scope of scopes) {
      for (const candidate of callMethod(scope, "querySelectorAll", selector)) {
        const text = getText(candidate);
        if (text) return text;
      }
    }
    return "";
  }
  function getLabel(element, labelAttributeNames) {
    for (const labelAttributeName of labelAttributeNames) {
      const attributeName = labelAttributeName.toLowerCase();
      if (attributeName === LABELLEDBY_ATTRIBUTE_NAME) {
        const reflectedText = getReflectedText(element);
        if (reflectedText) return reflectedText;
      }
      const value = getAttributeText(element, attributeName);
      if (!value) continue;
      if (attributeName !== LABELLEDBY_ATTRIBUTE_NAME) return value;
      const referencedText = value.split(ID_SEPARATOR_PATTERN).map((id) => getReferencedText(element, id)).filter(Boolean).join(" ");
      if (referencedText) return referencedText;
    }
    return null;
  }

  // src/normalizers/clickSignal.ts
  var POINTER_CURSOR = "pointer";
  var ROLE_ATTRIBUTE_NAME2 = "role";
  var HANDLER_PREFIX = "on";
  var ROOT_TAG_NAMES = ["HTML", "BODY"];
  var INTERACTIVE_SELECTOR = [
    "a[href]",
    "area[href]",
    "audio[controls]",
    "button",
    "embed",
    "iframe",
    "input",
    "label",
    "object",
    "option",
    "select",
    "summary",
    "textarea",
    "video[controls]",
    '[contenteditable]:not([contenteditable="false"])',
    // Interactive roles only: not structural ones (e.g., 'list'), keeping nothing within from being clickable
    ...[
      "button",
      "checkbox",
      "combobox",
      "link",
      "listbox",
      "menuitem",
      "menuitemcheckbox",
      "menuitemradio",
      "option",
      "radio",
      "searchbox",
      "slider",
      "spinbutton",
      "switch",
      "tab",
      "textbox"
    ].map((role) => `[role~="${role}"]`)
  ].join(", ");
  var OWN_MEANING_SELECTOR = `${INTERACTIVE_SELECTOR}, [role]`;
  var DEFAULT_SETTINGS10 = Object.freeze({
    role: "button",
    eventTypes: Object.freeze([
      "click",
      "mousedown",
      "mouseup",
      "pointerdown",
      "pointerup"
    ])
  });
  function getParent2(element) {
    const parent = readProperty(element, "parentElement") ?? null;
    if (parent) return parent;
    return callMethod(element, "getRootNode").host ?? null;
  }
  function hasPointerCursor(element) {
    return getComputedStyleOf(element)?.cursor === POINTER_CURSOR;
  }
  function hasOwnPointerCursor(element) {
    const parent = getParent2(element);
    return hasPointerCursor(element) && !(parent && hasPointerCursor(parent));
  }
  function hasHandler(element, eventTypes) {
    const recordedTypes = getEventTypes(element);
    return eventTypes.some((type) => {
      const handlerName = `${HANDLER_PREFIX}${type}`;
      return recordedTypes.has(type) || !callMethod(element, "hasAttribute", handlerName) && (readProperty(element, handlerName) ?? null) !== null;
    });
  }
  function isDelegating(element) {
    if (callMethod(element, "querySelector", INTERACTIVE_SELECTOR)) return true;
    if (hasPointerCursor(element)) return false;
    for (const descendant of callMethod(element, "querySelectorAll", "*")) {
      if (hasPointerCursor(descendant)) return true;
    }
    return false;
  }
  function isClickable(element, eventTypes) {
    if (hasTagName(element, ROOT_TAG_NAMES)) return false;
    if (callMethod(element, "matches", OWN_MEANING_SELECTOR)) return false;
    return hasOwnPointerCursor(element) || hasHandler(element, eventTypes) && !isDelegating(element);
  }
  function hasClickableAncestor(element, eventTypes) {
    for (let ancestor = getParent2(element); ancestor; ancestor = getParent2(ancestor)) {
      if (isClickable(ancestor, eventTypes)) return true;
    }
    return false;
  }
  function create10(settings) {
    const role = settings.role ?? DEFAULT_SETTINGS10.role;
    const eventTypes = settings.eventTypes ?? DEFAULT_SETTINGS10.eventTypes;
    return (liveElement, virtualElement) => {
      if (!isClickable(liveElement, eventTypes)) return;
      const parent = getParent2(liveElement);
      if (parent && callMethod(parent, "closest", INTERACTIVE_SELECTOR)) return;
      if (hasClickableAncestor(liveElement, eventTypes)) return;
      callMethod(virtualElement, "setAttribute", ROLE_ATTRIBUTE_NAME2, role);
    };
  }
  var clickSignal_default = configurable(create10);

  // src/normalizers/dataURL.ts
  var DATA_URL_PATTERN2 = /^(\s*data:)([^,]*),([\s\S]*)$/i;
  var DEFAULT_SETTINGS11 = Object.freeze({
    maxDataLength: 0,
    placeholder: "\u2026"
  });
  function create11(settings) {
    const maxDataLength = settings.maxDataLength ?? DEFAULT_SETTINGS11.maxDataLength;
    const placeholder = settings.placeholder ?? DEFAULT_SETTINGS11.placeholder;
    return (_liveElement, virtualElement) => {
      rewriteURLAttributes(virtualElement, (url) => {
        const match = DATA_URL_PATTERN2.exec(url);
        if (!match || match[3].length <= maxDataLength || match[3] === placeholder) return url;
        return `${match[1]}${match[2]},${placeholder}`;
      });
    };
  }
  var dataURL_default = configurable(create11);

  // src/normalizers/formState.ts
  var INPUT_TAG_NAME = "INPUT";
  var TEXTAREA_TAG_NAME = "TEXTAREA";
  var OPTION_TAG_NAME = "OPTION";
  var VALIDATED_TAG_NAMES = [INPUT_TAG_NAME, TEXTAREA_TAG_NAME, "SELECT"];
  var CHECKABLE_INPUT_TYPES2 = ["checkbox", "radio"];
  var INDETERMINATE_INPUT_TYPE = "checkbox";
  var VALUE_ATTRIBUTE_NAME = "value";
  var CHECKED_ATTRIBUTE_NAME = "checked";
  var SELECTED_ATTRIBUTE_NAME = "selected";
  var ARIA_CHECKED_ATTRIBUTE_NAME = "aria-checked";
  var ARIA_INVALID_ATTRIBUTE_NAME = "aria-invalid";
  var MIXED_VALUE2 = "mixed";
  var TRUE_VALUE2 = "true";
  var USER_INVALID_SELECTOR = ":user-invalid";
  var DEFAULT_SETTINGS12 = Object.freeze({
    excludedInputTypes: Object.freeze([
      "password",
      "file"
    ])
  });
  function hasAttribute3(element, attributeName) {
    return callMethod(element, "hasAttribute", attributeName);
  }
  function toggleAttribute(element, attributeName, isPresent) {
    callMethod(element, "toggleAttribute", attributeName, isPresent);
  }
  function setAttribute(element, attributeName, value) {
    callMethod(element, "setAttribute", attributeName, value);
  }
  function isUserInvalid(element) {
    try {
      return callMethod(element, "matches", USER_INVALID_SELECTOR);
    } catch {
      return false;
    }
  }
  function normalizeInput(liveElement, virtualElement, excludedInputTypes) {
    const type = (readProperty(liveElement, "type") ?? "").toLowerCase();
    if (excludedInputTypes.includes(type)) return;
    if (!CHECKABLE_INPUT_TYPES2.includes(type)) {
      const value = readProperty(liveElement, "value") ?? "";
      if (value !== readProperty(liveElement, "defaultValue")) {
        setAttribute(virtualElement, VALUE_ATTRIBUTE_NAME, value);
      }
      return;
    }
    const isChecked = !!readProperty(liveElement, "checked");
    if (isChecked !== !!readProperty(liveElement, "defaultChecked")) {
      toggleAttribute(virtualElement, CHECKED_ATTRIBUTE_NAME, isChecked);
    }
    if (type === INDETERMINATE_INPUT_TYPE && readProperty(liveElement, "indeterminate") && !hasAttribute3(virtualElement, ARIA_CHECKED_ATTRIBUTE_NAME)) {
      setAttribute(virtualElement, ARIA_CHECKED_ATTRIBUTE_NAME, MIXED_VALUE2);
    }
  }
  function normalizeTextarea(liveElement, virtualElement) {
    const value = readProperty(liveElement, "value") ?? "";
    if (value !== readProperty(liveElement, "defaultValue")) {
      callMethod(virtualElement, "replaceChildren", value);
    }
  }
  function normalizeOption(liveElement, virtualElement) {
    const isSelected = !!readProperty(liveElement, "selected");
    if (isSelected !== !!readProperty(liveElement, "defaultSelected")) {
      toggleAttribute(virtualElement, SELECTED_ATTRIBUTE_NAME, isSelected);
    }
  }
  function create12(settings) {
    const excludedInputTypes = settings.excludedInputTypes ?? DEFAULT_SETTINGS12.excludedInputTypes;
    return (liveElement, virtualElement) => {
      if (hasTagName(virtualElement, [INPUT_TAG_NAME])) {
        normalizeInput(liveElement, virtualElement, excludedInputTypes);
      } else if (hasTagName(virtualElement, [TEXTAREA_TAG_NAME])) {
        normalizeTextarea(liveElement, virtualElement);
      } else if (hasTagName(virtualElement, [OPTION_TAG_NAME])) {
        normalizeOption(liveElement, virtualElement);
      }
      if (hasTagName(virtualElement, VALIDATED_TAG_NAMES) && !hasAttribute3(virtualElement, ARIA_INVALID_ATTRIBUTE_NAME) && isUserInvalid(liveElement)) {
        setAttribute(virtualElement, ARIA_INVALID_ATTRIBUTE_NAME, TRUE_VALUE2);
      }
    };
  }
  var formState_default = configurable(create12);

  // src/normalizers/generatedText.ts
  var PSEUDO_ELEMENT_INSERTIONS = [
    ["::before", "prepend"],
    ["::after", "append"]
  ];
  var DEFAULT_SETTINGS13 = Object.freeze({
    altText: true,
    rawTextTagNames: Object.freeze(["IFRAME", "NOSCRIPT", "SCRIPT", "STYLE", "TEXTAREA", "TITLE"])
  });
  function getText2(content, altText) {
    if (altText && content.alt !== null) return content.alt;
    if (!content.isComplete) return "";
    return content.text.replace(ICON_GLYPH_PATTERN, "");
  }
  function create13(settings) {
    const altText = settings.altText ?? DEFAULT_SETTINGS13.altText;
    const rawTextTagNames = (settings.rawTextTagNames ?? DEFAULT_SETTINGS13.rawTextTagNames).map((tagName) => tagName.toUpperCase());
    return (liveElement, virtualElement) => {
      if (hasTagName(virtualElement, [...rawTextTagNames, ...VOID_TAG_NAMES])) return;
      for (const [pseudoElement, insertion] of PSEUDO_ELEMENT_INSERTIONS) {
        const text = getText2(getGeneratedContent(liveElement, pseudoElement), altText);
        if (!text.trim()) continue;
        callMethod(virtualElement, insertion, text);
      }
    };
  }
  var generatedText_default = configurable(create13);

  // src/normalizers/iconClass.ts
  var SVG_TAG_NAME = "SVG";
  var ICON_CLASS_DELIMITER = "-";
  var DEFAULT_SETTINGS14 = Object.freeze({
    iconClassPrefixes: Object.freeze([]),
    iconGlyphs: true,
    labelAttributeNames: DEFAULT_LABEL_ATTRIBUTE_NAMES,
    rawTextTagNames: Object.freeze(["IFRAME", "NOSCRIPT", "SCRIPT", "STYLE", "TEXTAREA", "TITLE"])
  });
  function getIconName(element, iconClassPrefixes) {
    for (const className of [...readProperty(element, "classList")].reverse()) {
      const iconClassPrefix = iconClassPrefixes.find((prefix) => className.startsWith(`${prefix}${ICON_CLASS_DELIMITER}`));
      if (iconClassPrefix === void 0) continue;
      return className.slice(iconClassPrefix.length + ICON_CLASS_DELIMITER.length);
    }
    return "";
  }
  function hasIconGlyph(element) {
    return PSEUDO_ELEMENTS.some((pseudoElement) => {
      const text = getGeneratedContent(element, pseudoElement).text.trim();
      return !!text && !text.replace(ICON_GLYPH_PATTERN, "").trim();
    });
  }
  function create14(settings) {
    const iconClassPrefixes = settings.iconClassPrefixes ?? DEFAULT_SETTINGS14.iconClassPrefixes;
    const iconGlyphs = settings.iconGlyphs ?? DEFAULT_SETTINGS14.iconGlyphs;
    const labelAttributeNames = settings.labelAttributeNames ?? DEFAULT_SETTINGS14.labelAttributeNames;
    const rawTextTagNames = (settings.rawTextTagNames ?? DEFAULT_SETTINGS14.rawTextTagNames).map((tagName) => tagName.toUpperCase());
    return (liveElement, virtualElement) => {
      if (hasTagName(virtualElement, [SVG_TAG_NAME, ...VOID_TAG_NAMES, ...rawTextTagNames])) return;
      if (readProperty(virtualElement, "childElementCount")) return;
      if (hasTextContent(virtualElement, labelAttributeNames)) return;
      const iconName = getIconName(virtualElement, iconClassPrefixes);
      if (!iconName && !(iconGlyphs && hasIconGlyph(liveElement))) return;
      const alt = getLabel(liveElement, labelAttributeNames) ?? iconName;
      callMethod(virtualElement, "prepend", createImage(virtualElement, alt));
    };
  }
  var iconClass_default = configurable(create14);

  // src/normalizers/imageSource.ts
  var SOURCE_ATTRIBUTE_NAME = "src";
  var DEFAULT_SETTINGS15 = Object.freeze({});
  function create15(_settings) {
    return (liveElement, virtualElement) => {
      if (!hasTagName(virtualElement, [IMAGE_TAG_NAME2])) return;
      const currentSource = readProperty(liveElement, "currentSrc") ?? "";
      if (!currentSource || currentSource === readProperty(liveElement, SOURCE_ATTRIBUTE_NAME)) return;
      callMethod(virtualElement, "setAttribute", SOURCE_ATTRIBUTE_NAME, currentSource);
    };
  }
  var imageSource_default = configurable(create15);

  // src/normalizers/svg.ts
  var SVG_TAG_NAME2 = "SVG";
  var SVG_LABEL_TAG_NAMES = ["title", "desc"];
  var DEFAULT_SETTINGS16 = Object.freeze({
    labelAttributeNames: DEFAULT_LABEL_ATTRIBUTE_NAMES
  });
  function getLabelElementText(svgElement) {
    for (const labelTagName of SVG_LABEL_TAG_NAMES) {
      const labelElement = callMethod(svgElement, "querySelector", labelTagName);
      const text = ((labelElement && readProperty(labelElement, "textContent")) ?? "").trim();
      if (text) return text;
    }
    return "";
  }
  function create16(settings) {
    const labelAttributeNames = settings.labelAttributeNames ?? DEFAULT_SETTINGS16.labelAttributeNames;
    return (liveElement, virtualElement) => {
      if (!hasTagName(virtualElement, [SVG_TAG_NAME2])) return;
      const label = getLabelElementText(virtualElement) || (getLabel(liveElement, labelAttributeNames) ?? "");
      return createImage(virtualElement, label);
    };
  }
  var svg_default = configurable(create16);

  // src/normalizers/textLabelAttribute.ts
  var DEFAULT_SETTINGS17 = Object.freeze({
    labelAttributeNames: DEFAULT_LABEL_ATTRIBUTE_NAMES,
    rawTextTagNames: Object.freeze(["IFRAME", "NOSCRIPT", "SCRIPT", "STYLE", "TEXTAREA", "TITLE"])
  });
  function create17(settings) {
    const labelAttributeNames = settings.labelAttributeNames ?? DEFAULT_SETTINGS17.labelAttributeNames;
    const rawTextTagNames = (settings.rawTextTagNames ?? DEFAULT_SETTINGS17.rawTextTagNames).map((tagName) => tagName.toUpperCase());
    return (liveElement, virtualElement) => {
      if (hasTagName(virtualElement, rawTextTagNames)) return;
      const label = getLabel(liveElement, labelAttributeNames);
      if (!label) return;
      if (hasTagName(virtualElement, [IMAGE_TAG_NAME2])) {
        if (!getAttributeText(virtualElement, ALT_ATTRIBUTE_NAME)) {
          callMethod(virtualElement, "setAttribute", ALT_ATTRIBUTE_NAME, label);
        }
        return;
      }
      if (hasTagName(virtualElement, VOID_TAG_NAMES)) return;
      if (!hasTextContent(virtualElement, labelAttributeNames)) {
        callMethod(virtualElement, "prepend", label);
      }
    };
  }
  var textLabelAttribute_default = configurable(create17);

  // src/normalizers/url.ts
  var RELATIVIZED_PROTOCOLS = ["file:", "http:", "https:"];
  var ABSOLUTE_URL_PATTERN = /^\s*(?:[a-z][a-z\d+.-]*:|\/\/)/i;
  var AMBIGUOUS_PATH_PATTERN = /^(?:[^/?#]*:|\/\/)/;
  var DEFAULT_SETTINGS18 = Object.freeze({});
  function getDirectory(pathname) {
    return pathname.slice(0, pathname.lastIndexOf("/") + 1);
  }
  function relativize(value, base) {
    if (!ABSOLUTE_URL_PATTERN.test(value) || !URL.canParse(value.trim(), base.href)) return value;
    const url = new URL(value.trim(), base.href);
    if (!RELATIVIZED_PROTOCOLS.includes(url.protocol) || url.protocol !== base.protocol || url.host !== base.host || url.username || url.password) return value;
    if (url.pathname === base.pathname && url.search === base.search && url.hash) return url.hash;
    const directory = getDirectory(base.pathname);
    const path = url.pathname.startsWith(directory) ? url.pathname.slice(directory.length) || "./" : url.pathname;
    if (AMBIGUOUS_PATH_PATTERN.test(path)) return path === url.pathname ? value : `./${path}${url.search}${url.hash}`;
    return `${path}${url.search}${url.hash}`;
  }
  function create18(_settings) {
    return (liveElement, virtualElement) => {
      const baseUri = readProperty(liveElement, "baseURI") ?? null;
      if (!baseUri || !URL.canParse(baseUri)) return;
      const base = new URL(baseUri);
      rewriteURLAttributes(virtualElement, (url) => relativize(url, base));
    };
  }
  var url_default = configurable(create18);

  // src/normalizers/wrapper.ts
  var HTML_NAMESPACE6 = "http://www.w3.org/1999/xhtml";
  var COMMENT_NODE2 = 8;
  var WHITESPACE_PATTERN4 = /^[ \t\n\f\r]*$/;
  var CONTENTS_DISPLAY2 = "contents";
  var INLINE_DISPLAY_PREFIX2 = "inline";
  var BLOCK_DISPLAY_PATTERN = /^(block|flex|flow-root|grid|list-item|table)\b/;
  var INLINE2 = "inline";
  var BLOCK = "block";
  var DEFAULT_SETTINGS19 = Object.freeze({
    tagNames: Object.freeze(["DIV", "SPAN"])
  });
  function getOuterDisplay(display) {
    if (display.startsWith(INLINE_DISPLAY_PREFIX2)) return INLINE2;
    if (BLOCK_DISPLAY_PATTERN.test(display)) return BLOCK;
    return display;
  }
  function getOnlyChild(element) {
    let child = null;
    let hasWhitespace = false;
    for (const node of readProperty(element, "childNodes")) {
      const nodeType = readProperty(node, "nodeType");
      if (nodeType === ELEMENT_NODE) {
        if (child) return { child: null, hasWhitespace };
        child = node;
        continue;
      }
      if (nodeType === TEXT_NODE) {
        if (!WHITESPACE_PATTERN4.test(node.nodeValue ?? "")) return { child: null, hasWhitespace };
        hasWhitespace ||= !!node.nodeValue;
        continue;
      }
      if (nodeType !== COMMENT_NODE2) return { child: null, hasWhitespace };
    }
    return { child, hasWhitespace };
  }
  function create19(settings) {
    const tagNames = (settings.tagNames ?? DEFAULT_SETTINGS19.tagNames).map((tagName) => tagName.toUpperCase());
    return (liveElement, virtualElement) => {
      if (readProperty(virtualElement, "namespaceURI") !== HTML_NAMESPACE6) return;
      if (!tagNames.includes(getTagName(virtualElement).toUpperCase())) return;
      if (callMethod(virtualElement, "hasAttributes")) return;
      if (getVirtualShadowRoot(virtualElement)) return;
      const { child, hasWhitespace } = getOnlyChild(virtualElement);
      if (!child) return;
      const liveChild = getLiveCounterpart(child) ?? child;
      const display = getComputedStyleOf(liveElement)?.display;
      const childDisplay = getComputedStyleOf(liveChild)?.display;
      if (display === void 0 || childDisplay === void 0) return;
      const isContents = display === CONTENTS_DISPLAY2;
      const outerDisplay = getOuterDisplay(display);
      if (!isContents && outerDisplay !== getOuterDisplay(childDisplay)) return;
      if (hasWhitespace && (isContents || outerDisplay === INLINE2)) return;
      return child;
    };
  }
  var wrapper_default = configurable(create19);

  // src/transform.ts
  var FRAME_TAG_NAMES = ["iframe", "frame"];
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

  // src/idiomize.ts
  var DEFAULT_TRANFORM_OPTIONS = {
    crossFrame: true
  };
  function composeCallbacks(callbacks) {
    return (liveElement, virtualElement) => {
      for (const callback of callbacks) {
        const replacement = callback(liveElement, virtualElement);
        if (replacement !== void 0) return replacement;
      }
    };
  }
  function idiomize(dom, callbacks = [], options = {}) {
    const effectiveOptions = {
      ...DEFAULT_TRANFORM_OPTIONS,
      ...options ?? {}
    };
    return transformWith(dom, callbacks, effectiveOptions);
  }
  function idiomizeElement(liveElement, callbacks = [], virtualElement = liveElement) {
    const replacement = composeCallbacks(callbacks)(liveElement, virtualElement);
    return replacement === void 0 ? void 0 : replacement;
  }

  // src/api.browser.ts
  window.idomatic = {
    idiomize,
    idiomizeElement,
    exposeClosedShadowRoots,
    exposeEventListeners,
    filters: filters_exports,
    normalizers: normalizers_exports
  };
})();
