import { configurable } from "../util.callback.js";
import { callMethod, readProperty } from "../util.dom.js";
const DEFAULT_SETTINGS = Object.freeze({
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
export {
  DEFAULT_SETTINGS,
  attribute_default as default
};
