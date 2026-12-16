import { transformWith } from "./transform.js";
const DEFAULT_TRANFORM_OPTIONS = {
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
export {
  idiomize,
  idiomizeElement
};
