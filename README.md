# iDOMatic

**iDOMatic** (Idiomatic DOM) makes a DOM syntactically idiomatic for LLMs: it recovers meaning the serialised DOM does not express, and removes what is redundant or irrelevant to it. For instance, to ground a web agent with DOM snapshots that read like the page.

### Example

``` html
<section id="menu" class="container" data-v-7f3a2b>
  <!-- Pizza menu -->
  <div>
    <div><h1 role="heading">Our Pizza</h1></div>
  </div>
  <ul role="list">
    <li>
      <svg viewBox="0 0 24 24"><title>Margherita</title><path d="M12 2 2 22h20z"/></svg>
      <h2>Margherita</h2>
      <p>
        Mozzarella,   tomatoes and basil.
      </p>
      <span aria-hidden="false"></span>
      <button type="submit" title="Add to order" onclick="add(1)"></button>
    </li>
    <li>
      <img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==" alt="Capricciosa" loading="lazy">
      <h2>Capricciosa</h2>
      <p>Ham, mushrooms,<br> artichokes and olives.</p>
      <span><i class="fa fa-star"></i> Bestseller</span>
      <div style="cursor: pointer">Details</div>
    </li>
  </ul>
  <img src="https://pixel.example.com/t.gif" width="1" height="1">
  <script>trackView("menu");</script>
</section>
```

<p align="center">↓</p>

``` html
<section id="menu" class="container">
  <h1>Our Pizza</h1>
  <ul>
    <li>
      <img alt="Margherita">
      <h2>Margherita</h2>
      <p>Mozzarella, tomatoes and basil.</p>
      <button>Add to order</button>
    </li>
    <li>
      <img src="data:image/png;base64,…" alt="Capricciosa">
      <h2>Capricciosa</h2>
      <p>Ham, mushrooms,<br>artichokes and olives.</p>
      <span><i><img alt="star"></i> Bestseller</span>
      <div role="button">Details</div>
    </li>
  </ul>
</section>
```

<a href="https://webfuse-com.github.io/iDOMatic" target="_blank">
  <img src="./.github/demo.png" alt="Try the Demo">
</a>

##

### Integration

#### Module

``` console
npm install webfuse-com/idomatic
```

> Install [jsdom](https://github.com/jsdom/jsdom) to use the library with Node.js:
> ``` console
> npm install jsdom
> ```

``` js
import * as iDOMatic from "@webfuse-com/idomatic";
```

#### Browser

``` html
<script src="dist.browser/iDOMatic.js"></script>
```

> The browser bundle exposes the API via the global `window.idomatic`.

##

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

> Callbacks run with their defaults, or with custom settings via `.withSettings()` (e.g., `filters.element.withSettings({ selectors: [ ".ad" ] })`). Normalizers go first, filters after: see the recommended order in the documentation.

> Open shadow roots are transformed and kept in the virtual DOM (serialisable). Closed shadow roots are transformed if attached after `exposeClosedShadowRoots()`; event listeners are read if added after `exposeEventListeners()`. Call both ahead of page scripts.

> Read the full [API Documentation](./DOCS.md).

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

##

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