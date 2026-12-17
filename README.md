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
| `clickSignal` | Gives `role="button"` to elements that only a pointer cursor or a click listener shows to be clickable, as that cue is lost in serialisation: `<div role="button">Details</div>`. |
| `dataURL` | Shortens data URLs to their media type, as the encoded bytes mean nothing to an LLM but inflate the snapshot: `src="data:image/png;base64,…"`. |
| `formState` | Writes the current form state (values, checked and selected states, indeterminate and user-invalid fields) as attributes, as the markup only holds the defaults: `<option selected>`, `aria-checked="mixed"`, `aria-invalid="true"`. |
| `generatedText` | Inserts rendered `::before` and `::after` text as content (alt text preferred, icon glyphs stripped), as text from CSS does not appear in the markup: `<h2>Funghi (new)</h2>`. |
| `iconClass` | Adds an image to icon font elements, labelled by the icon name of the class or by their label, as the glyph only exists in the font: `<i class="fa fa-star"><img alt="star"></i>`. |
| `imageSource` | Writes the image source actually shown (e.g., chosen from `srcset`) to `src`, as the choice is only made at runtime: `<img src="funghi-1x.jpg">`. |
| `svg` | Replaces SVGs by images labelled by their `title` and `desc` text or by their label, as vector markup is verbose and says nothing as text: `<img alt="Margherita">`. |
| `textLabelAttribute` | Promotes a label (`aria-labelledby`, `aria-label`, `title`) to the text of elements without text, or to `alt` of images, so the name shows where content is read: `<button>Add to order</button>`. |
| `url` | Rewrites absolute URLs of the same server as relative URLs, as the origin repeats on every link: `href="menu.html"`. |
| `wrapper` | Replaces `div` and `span` wrappers without attributes by their only child where rendering stays the same, as they add depth but no meaning: `<div><div><h1>…</h1></div></div>` → `<h1>…</h1>`. |

#### Filters

Remove what is redundant or irrelevant.

| Filter | |
| :- | :- |
| `attribute` | Removes browser instructions (e.g., `style`, `loading`, `nonce`), event handler attributes and framework attributes (e.g., `data-v-*`), as they say nothing about content: `<p style="…" data-v-7f3a2b>` → `<p>`. |
| `comment` | Removes comments, as they are not part of the rendered page: `<!-- Pizza menu -->` → (removed). |
| `defaultAttribute` | Removes attributes set to their default value, as they state what applies anyway: `<button type="submit">` → `<button>`. |
| `element` | Removes scripts, styles, `noscript`, templates and resource links (structured data is kept), as they carry behaviour or presentation rather than content: `<script>…</script>` → (removed). |
| `emptyAttribute` | Removes empty attributes that mean nothing when empty, keeping those that do (e.g., `alt=""`): `class=""` → (removed). |
| `emptyImage` | Removes images with neither a telling source nor a label, including tracking pixels, as they convey nothing: `<img src="t.gif" width="1" height="1">` → (removed). |
| `emptyNode` | Removes elements without attributes or content, and empty text, while an inline element with only whitespace becomes a space: `<span></span>` → (removed). |
| `implicitRole` | Removes a role equal to the element's native role, as it repeats what the tag states: `<ul role="list">` → `<ul>`. |
| `redundantAria` | Removes ARIA that restates default values, native states or the content: `<span aria-hidden="false">` → `<span>`. |
| `whitespace` | Collapses whitespace the browser does not render, across text nodes and element boundaries: `<p>⏎  Mozzarella,   tomatoes</p>` → `<p>Mozzarella, tomatoes</p>`. |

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
| `idiomize` | Fixtures by group (`test/idiomize/<GROUP>/*.test.html`), cases in `test/idiomize.cases.test.js` |
| `idiomizeElement` | Single element application and own traversal (`test/idiomizeElement/*.test.html`) |

| Flag | Description | Default |
| :- | :- | :- |
| `--no-headless` | Show the browsers. | – |
| `--timeout <ms>` | Keep visible browsers open after each fixture. | `2000` |
| `--keepalive` | Do not close browsers. | – |
| `--concurrency <N>` | Parallel browsers. | `4` |