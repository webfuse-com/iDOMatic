# iDOMatic API

`iDOMatic` is a typed JavaScript library to make a DOM syntactically idiomatic for LLMs: recover meaning that the serialised DOM would otherwise not express (normalizers), and remove what is redundant or irrelevant (filters).

## Installation

#### Module

``` console
npm install webfuse-com/idomatic
```

``` js
import { idiomize, filters, normalizers } from "@webfuse-com/idomatic";
```

#### Browser

``` html
<script src="dist.browser/iDOMatic.js"></script>
```

> The browser bundle exposes the API via the global `window.idomatic`.

## Transforming Functions

### `idiomize()`

Transform a DOM (sub)tree by callbacks. The result is a copy, unless transformed in place. Same-origin frames are transformed into.

``` ts
function idiomize(
  dom: Document | Element,
  callbacks?: TransformCallback[],
  options?: Partial<TransformOptions>
): Node | null
```

#### Parameters

| Parameter | Description | Range |
| :- | :- | :- |
| `dom` | Document or subtree to transform. A document is transformed from its root element. | `Document`, `Element` |
| `callbacks` | Callbacks to apply to every element, in order (see [Callbacks](#callbacks)). | `TransformCallback[]`; default `[]` |
| `options.virtualDOM` | Copy to transform instead of a fresh clone. Elements are paired by position. Pass `dom` itself to transform the live DOM in place. | `Document`, `Element`; default: a clone of `dom` |
| `options.crossFrame` | Transform into same-origin frames. Otherwise, frames are transformed as elements only. | `boolean`; default `true` |

#### Return Value

The root of the transformed copy, as passed: for a document, its root element, otherwise the element itself. Transformed in place, the live root. Replaced by a callback, the root's replacement; removed, `null`. Open shadow roots are copied as serialisable, so `element.getHTML({ serializableShadowRoots: true })` includes them.

#### Examples

``` ts
// Idiomatic snapshot of the document
const snapshot = idiomize(document, [
  normalizers.svg,
  normalizers.textLabelAttribute,
  filters.element,
  filters.emptyNode,
  filters.whitespace
])?.outerHTML;

// A callback with custom settings
idiomize(document.body, [ normalizers.iconClass.withSettings({ iconClassPrefixes: [ "fa" ] }) ]);

// In place: transform the page itself
idiomize(document, [ filters.comment ], { virtualDOM: document });

// Frames as elements only: their contents are not transformed
idiomize(document, [ filters.whitespace ], { crossFrame: false });
```

### `idiomizeElement()`

Apply callbacks to a single element, for a traversal of one's own: neither descendants, nor shadow roots or frames.

``` ts
function idiomizeElement(
  liveElement: Element,
  callbacks?: TransformCallback[],
  virtualElement?: Element
): Node | null | undefined
```

#### Parameters

| Parameter | Description | Range |
| :- | :- | :- |
| `liveElement` | Element to read state off (e.g., computed styles, properties). | `Element` |
| `callbacks` | Callbacks to apply, in order; the first to return a replacement ends the chain. | `TransformCallback[]`; default `[]` |
| `virtualElement` | Element to transform. | `Element`; default `liveElement` (in place) |

#### Return Value

The replacement, not applied: a node to replace the virtual element by, `null` to remove it, `undefined` to keep it.

To traverse as `idiomize()` does: children first, their outcomes applied right away; then the element; then children its callbacks added (e.g., an image for an icon). A replacement element is to be visited where it occurs, unless visited already (e.g., a descendant unwrapped), its own replacement taking the element's place.

#### Examples

``` ts
const replacement = idiomizeElement(element, [ normalizers.svg ]);

if(replacement !== undefined) {
  replacement ? element.replaceWith(replacement) : element.remove();
}
```

## Setup Functions

Call ahead of page scripts (e.g., at document start). Without, listeners and closed shadow roots attached before are not seen.

| Function | Description |
| :- | :- |
| `exposeClosedShadowRoots(): void` | Record closed shadow roots attached from now on, so they can be traversed. |
| `exposeEventListeners(): void` | Record event listeners added and removed from now on, so they can be read (see [`clickSignal`](#normalizers)). `once` listeners are unrecorded once they fired, unless they stop immediate propagation. |

## Callbacks

Callbacks run per element, children first, in the order listed. Each sees the outcome of its predecessors, and of what they added (e.g., an image created by a normalizer is visited by the filters after it).

Callbacks with settings run with their defaults as is, or with custom settings via `.withSettings()`. Each setting replaces its own default only.

``` ts
filters.attribute.withSettings({ attributeNames: [ "class" ] });  // Default patterns still apply
filters.attribute.withSettings({ attributeNames: [ "class" ], attributePatterns: [] });
```

### Normalizers

Recover meaning the serialised DOM does not express, as far as the element or its surroundings provide it.

| Normalizer | Does | Settings |
| :- | :- | :- |
| `clickSignal` | Adds a role to elements only a pointer cursor (not inherited), a handler property, or a recorded listener show to be clickable. Not within interactive elements, nor nested. | `role`: `"button"`; `eventTypes`: `click`, `mousedown`, `mouseup`, `pointerdown`, `pointerup` |
| `dataURL` | Shortens data URLs to their media type (e.g., `data:image/png;base64,…`): their data says nothing, at a cost. In all URL attributes, including image candidates (`srcset`). | `maxDataLength`: `0`; `placeholder`: `"…"` |
| `formState` | Writes the current form state to attributes: `value`, `checked`, `selected`; `aria-checked="mixed"` of indeterminate checkboxes; `aria-invalid="true"` of user-invalid controls. | `excludedInputTypes`: `password`, `file` |
| `generatedText` | Adds `::before` and `::after` text as content, preferring CSS alt text (`content: "★" / "Favorite"`). Icon glyphs and partial content (e.g., counters) are left out. | `altText`: `true`; `rawTextTagNames` |
| `iconClass` | Adds an image to empty icon font elements, of their label or icon name as `alt`. Icons by class prefix (e.g., `fa` for `fa-house`) or by private use glyph. | `iconClassPrefixes`: none; `iconGlyphs`: `true`; `labelAttributeNames`; `rawTextTagNames` |
| `imageSource` | Writes the source an image shows (`currentSrc`, e.g., of `srcset` or `<picture>`) to `src`. | |
| `svg` | Replaces SVGs by an image, of their `<title>`, `<desc>`, or label as `alt`. | `labelAttributeNames` |
| `textLabelAttribute` | Adds labels as content: as text of elements without any, as `alt` of images without one. | `labelAttributeNames`; `rawTextTagNames` |
| `url` | Makes URLs of the document's own server relative: fragment, path within the directory, or path. | |
| `wrapper` | Replaces generic wrappers without attributes by their only child, where line breaks stay the same. | `tagNames`: `DIV`, `SPAN` |

> `labelAttributeNames` defaults to `aria-labelledby`, `aria-label`, `title`, in order of precedence. `aria-labelledby` also resolves references set from script (`ariaLabelledByElements`).

> `rawTextTagNames` defaults to `IFRAME`, `NOSCRIPT`, `SCRIPT`, `STYLE`, `TEXTAREA`, `TITLE`: elements of text not rendered as markup, or not as such (e.g., a textarea's value), not written into.

### Filters

Remove what is redundant (said otherwise already) or irrelevant (saying nothing on the content).

| Filter | Removes | Settings |
| :- | :- | :- |
| `attribute` | Attributes instructing the browser (e.g., `style`, `nonce`, `loading`, `integrity`), event handlers, and attributes of frameworks. Any by configuration. | `attributeNames`; `attributePatterns`: `/^on/`, `/^data-v-/`, `/^_ngcontent-/`, `/^_nghost-/`, `/^ng-reflect-/` |
| `comment` | Comments, including markers of frameworks (e.g., `<!--$-->`). | |
| `defaultAttribute` | Attributes of their default value (e.g., `type="text"`, `method="get"`, `colspan="1"`, `target="_self"`). Not inherited ones (e.g., `translate`). | |
| `element` | Elements of no content to the reader: scripts (not of JSON-LD), styles, `noscript`, templates, links to resources. Any by configuration. | `tagNames`: `NOSCRIPT`, `SCRIPT`, `STYLE`, `TEMPLATE`; `selectors`: none; `preservedScriptTypes`: `application/ld+json`; `resourceLinkRelations` |
| `emptyAttribute` | Empty attributes of no meaning when empty (e.g., `class=""`). Not boolean ones, nor those of a meaning when empty (e.g., `alt=""`, `href=""`, `value=""`). | `preservedAttributeNames`; `dataAttributes`: `true` (kept) |
| `emptyImage` | Images of neither a source nor a label. A data URL, or a pixel (e.g., tracking), counts as of no source. | `labelAttributeNames`: `alt`, `aria-label`, `aria-labelledby`, `title`; `pixelSize`: `1` |
| `emptyNode` | Empty text, and elements of no attributes, no shadow root, and nothing but whitespace and such elements. Inline ones of whitespace become a space. | `preservedTagNames`: void elements, table structure, media, frames, form content, `SLOT`, `TEMPLATE` |
| `implicitRole` | Roles an element is of natively, in its context (e.g., `role="button"` of a button, `role="banner"` of a top-level header). | |
| `redundantAria` | ARIA of default values (e.g., `aria-hidden="false"`), repeating native states (e.g., `aria-disabled` along with `disabled`), or names repeating the content. | |
| `whitespace` | Whitespace rendered as one space: across text nodes and into inline elements; none at line edges (blocks, `<br>`). Preserved whitespace (e.g., `<pre>`) and raw text (e.g., `<textarea>`) are kept. | — |

> `filters.whitespace` is a plain callback: it has no settings, and no `.withSettings()`.

## Order

Callbacks see the outcome of those listed before them. Normalizers first, recovering what filters would otherwise remove; filters then; structure and whitespace last:

``` ts
idiomize(document, [
  normalizers.formState,
  normalizers.imageSource,
  normalizers.generatedText,
  normalizers.svg,
  normalizers.iconClass,
  normalizers.textLabelAttribute,
  normalizers.clickSignal,
  normalizers.url,
  normalizers.dataURL,
  filters.element,
  filters.attribute,
  filters.comment,
  filters.emptyAttribute,
  filters.defaultAttribute,
  filters.implicitRole,
  filters.redundantAria,
  filters.emptyImage,
  filters.emptyNode,
  normalizers.wrapper,
  filters.whitespace
]);
```

| Order | Why |
| :- | :- |
| `generatedText` before `iconClass`, `textLabelAttribute` | Generated text counts as content: no label added along with it. |
| `textLabelAttribute` before `redundantAria` | A label made content is redundant as an attribute. |
| `attribute`, `emptyAttribute` before `emptyNode` | An element of a meaningless attribute only is empty once the attribute is removed. |
| `imageSource` before `url`, `dataURL` | The source an image shows is absolute: made relative, or shortened, after. |
| `emptyNode` before `wrapper` | A wrapper of an empty sibling has a single child once the sibling is removed. |
| `whitespace` last | Whitespace is collapsed as left by all others (e.g., spaces of removed elements). |

## Traversal

| Behaviour | Description |
| :- | :- |
| Children first | An element's callbacks run once its children are transformed, their outcomes applied. |
| Replacements | An element replacing another is visited where it occurs (e.g., an image for an SVG), standing for the element it replaces. A descendant (e.g., unwrapped) is not visited again. |
| Added children | Children a callback adds (e.g., an image for an icon) are visited before the next callback runs. |
| Live counterparts | Callbacks read state off the live DOM: computed styles, properties, listeners. New elements stand for themselves, or for the element they replace. |
| Termination | No element is visited twice. An element created by a callback, replaced by another one, is not visited again. |
| In place | The live DOM changes as the walk goes on: callbacks may see parts transformed already. |

## Shadow DOM

| Behaviour | Description |
| :- | :- |
| Traversal | Open shadow roots are traversed before the light DOM, and copied (serialisable). |
| Closed shadow roots | Traversed if attached after `exposeClosedShadowRoots()`. Otherwise, their contents are not transformed. |
| Labels | ID references resolve within the element's own shadow tree first, then the document. References set from script cross shadow boundaries. |

## Environment

Browsers are the target environment. Node is supported for compatibility (e.g., with jsdom), as far as its DOM implementation provides what callbacks read (e.g., jsdom computes no `::before` content, nor `currentSrc`). Where no style is computed at all (e.g., a document without a window), callbacks depending on it keep what they cannot tell (e.g., `whitespace` collapses nothing, `wrapper` unwraps nothing).

## Types

Types are provided for TypeScript usage:

``` ts
import type { ConfigurableTransformCallback, TransformCallback, TransformOptions } from "@webfuse-com/idomatic";
```

| Type | Description |
| :- | :- |
| `TransformCallback` | `(liveElement: Element, virtualElement: Element) => Node \| null \| void`: a replacement, `null` to remove, nothing to keep. |
| `ConfigurableTransformCallback<S>` | A `TransformCallback` of default settings, with `withSettings(settings?: Partial<S>)` to compile one with custom settings. |
| `TransformOptions` | `virtualDOM`, `crossFrame`. |

## Custom Callbacks

A callback reads the live element and transforms the virtual one: changed in place, replaced (return a node), or removed (return `null`).

``` ts
// Remove elements of a class, as long as they are not focusable
const removeTooltips: TransformCallback = (liveElement, virtualElement) => {
  if(virtualElement.classList.contains("tooltip") && liveElement.tabIndex < 0) return null;
};

idiomize(document, [ removeTooltips, filters.whitespace ]);
```