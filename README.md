# iDOMatic

**iDOMatic** (Idiomatic DOM) makes a DOM syntactically idiomatic for LLMs: it recovers meaning the serialised DOM does not express, and removes what is redundant or irrelevant to it. For instance, to ground a web agent with DOM snapshots that read like the page.

### Example

``` js
import { idiomize, filters, normalizers } from "@webfuse-com/idomatic";

// Create an idiomatic DOM snapshot:
const idiomaticDOMSnapshot = () => {
  return idiomize(document, [
    normalizers.svg,
    normalizers.textLabelAttribute,
    filters.element,
    filters.attribute,
    filters.emptyNode,
    filters.whitespace
  ])?.outerHTML;
};

// Configure a callback:
idiomize(document, [
  normalizers.iconClass.withSettings({ iconClassPrefixes: [ "fa" ] })
]);
```

### Integration

#### Module

``` console
npm install webfuse-com/idomatic
```

``` js
import * as iDOMatic from "@webfuse-com/idomatic";
```

#### Browser

``` html
<script src="dist.browser/iDOMatic.js"></script>
```

> The browser bundle exposes the API via the global `window.idomatic`.

### Shadow DOM

Open shadow roots are transformed and kept in the virtual DOM (serialisable). Closed shadow roots are transformed if attached after `exposeClosedShadowRoots()`; event listeners are read if added after `exposeEventListeners()`. Call both ahead of page scripts.

### Usage

``` ts
idiomize(
  dom: Document | Element,
  callbacks?: TransformCallback[],
  options?: Options
): Node | null  // virtual DOM (root as passed, or its replacement)

idiomizeElement(
  liveElement: Element,
  callbacks?: TransformCallback[],
  virtualElement?: Element  // liveElement: in place
): Node | null | undefined  // replacement, not applied
```

``` ts
type TransformCallback = (liveElement: Element, virtualElement: Element) => Node | null | void;

type Options = {
  virtualDOM?: Document | Element;  // pass dom to transform in place
  crossFrame?: boolean;             // true: transform into same-origin frames
};
```

> Callbacks run per element, children first, in the order given: each sees the outcome of those before it. Elements a callback creates (e.g., an image for an SVG) are visited by the callbacks after it.

### Callbacks

#### Normalizers

Recover meaning the markup does not state.

| Normalizer | |
| :- | :- |
| `clickSignal` | Role of elements only a cursor or listener shows to be clickable |
| `dataURL` | Data URLs shortened to their media type |
| `formState` | Current form state as attributes |
| `generatedText` | `::before` and `::after` text as content |
| `iconClass` | Image of icon font elements |
| `imageSource` | Image source shown as `src` |
| `svg` | SVGs as images |
| `textLabelAttribute` | Labels as content |
| `url` | Same-server URLs as relative |
| `wrapper` | Generic wrappers replaced by their only child |

#### Filters

Remove what is redundant or irrelevant.

| Filter | |
| :- | :- |
| `attribute` | Browser instructions, event handlers, framework attributes |
| `comment` | Comments |
| `defaultAttribute` | Attributes of their default value |
| `element` | Scripts, styles, templates, resource links |
| `emptyAttribute` | Empty attributes of no meaning when empty |
| `emptyImage` | Images of no source nor label; tracking pixels |
| `emptyNode` | Empty elements and text |
| `implicitRole` | Roles of the element's native role |
| `redundantAria` | ARIA stating what is stated already |
| `whitespace` | Whitespace not rendered |

> Callbacks run with their defaults, or with custom settings via `.withSettings()` (e.g., `filters.element.withSettings({ selectors: [ ".ad" ] })`). Normalizers go first, filters after: see the recommended order in the documentation.

> Read the full [API Documentation](./DOCS.md).

### Experiments

#### Setup

``` console
npm install
```

#### Build

``` console
npm run build
```

> Tests and debugging use the browser build (`dist.browser/iDOMatic.js`): build first.

#### Test

``` console
npm run test
```

``` console
npm run test:<SUITE> -- [<FLAG>*]
```

| Suite | Note |
| :- | :- |
| `idiomize` | _Fixtures by group (`test/idiomize/<GROUP>/*.test.html`), cases in `test/idiomize.cases.test.js`_ |
| `idiomizeElement` | _Single element application and own traversal (`test/idiomizeElement/*.test.html`)_ |

| Flag | Description | Default |
| :- | :- | :- |
| `--no-headless` | Show the browsers. | – |
| `--timeout <ms>` | Keep visible browsers open after each fixture. | `2000` |
| `--keepalive` | Do not close browsers. | – |
| `--concurrency <N>` | Parallel browsers. | `4` |