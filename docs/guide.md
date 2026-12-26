# Guide and API

## Choose a mode

For a 32px circular parent with 12px padding and a 2px border, a child at the padding edge gets 18px. For an elliptical parent, subtract the horizontal and vertical insets independently. If a resulting axis is zero the corner is square. The centers coincide for positive axes in the geometric case, but an ellipse offset is not generally another ellipse. A minimum radius is a stylistic override. The default auto strategy falls back to the original computed CSS corner when either derived axis is exhausted. This prevents square corners propagating through nested independent components. The strict strategy disables this fallback. The preserve strategy leaves authored CSS intact. The original computed radius is captured before ownership; detach and reattach to refresh it after stylesheet changes.

Use CSS tokens for static known dimensions: `border-radius: max(0px, calc(var(--outer-radius) - var(--inset)))`. Use the pure numeric helper when you already know the boxes. Use the runtime for dynamic unknown DOM geometry. Padding mode deliberately ignores margin, wrapper offsets and gap; geometry includes them. No mode promises arbitrary shape matching.

## API

```ts
import { startAutoRadius, attachAutoRadius } from 'concentric-radius';
const controller = startAutoRadius(document, { mode: 'padding', debug: true });
controller.refresh(); // schedule a batch
controller.refresh(document.querySelector('main')!); // scoped
controller.disconnect();
const detach = attachAutoRadius(document.querySelector('button')!, { source: 'parent' });
detach();
```

Package imports assume an installed local tarball until publication. Entry points are ESM only: root, /core, /dom, /react. All are safe to import without a browser. `startAutoRadius()` without a DOM returns an inert controller.

Options: strategy ('auto' by default, 'strict', or 'preserve'), mode ('padding' or 'geometry'), source ('nearest-rounded', 'parent', or a containing HTMLElement in the same style root), minRadius (0), observe (true), debug (false, console diagnostics), epsilon (0.01 CSS px). The first registration chooses observation policy for that root; duplicate registrations do not take over ownership. `data-radius-root` sets an ancestor boundary, including a zero-radius source; `data-auto-radius="off"` disables declarative discovery. Attribute mode overrides the programmatic default.

The pure /core entry exports normalizeRadii(radii, size), deriveRadii(source, sourceSize, targetSize, insets, minRadius?), resolveCorner(value, size), resolveLength(value, basis). Radii use tl/tr/br/bl pairs {x,y}; insets use top/right/bottom/left. Invalid numeric inputs throw RangeError; unsupported strings return null.

## Integration

React:
```tsx
import { useAutoRadius } from 'concentric-radius/react';
function Save() {
  const ref = useAutoRadius<HTMLButtonElement>();
  return <button ref={ref}>Save</button>;
}
```
Use a single root controller instead if adopting declarative attributes across an app. React portals use physical ancestry. Vue/Svelte/vanilla: initialize a controller after mount and disconnect on unmount, or use attachAutoRadius on a populated element ref. Tailwind utilities can supply parent border radius/padding; there is no Tailwind, Vue or Svelte adapter. Electron renderer uses the same browser entry; actual Electron verification is separate.

Bootstrap: the [live account card](https://skhv22.github.io/concentric-radius/) uses Bootstrap 5 CSS and standard cards and form controls. Add `data-auto-radius` to the nested rounded surfaces; avoid `.rounded-*` utilities on these targets because they apply `!important`. For padding mode, place the padding on the rounded source itself rather than an unrounded wrapper such as `.card-body`. Use geometry mode when actual wrapper offsets matter. Bootstrap is needed only for the example, not by the runtime.

The demo independently adjusts the outer source and inner card padding, offset, and target selection. Unchecking a target restores its original CSS; opted-in descendants use the current radius of their nearest source. Open the current markup in the [editable playground](https://skhv22.github.io/concentric-radius/playground.html), or paste your own HTML and inline CSS. Bootstrap CSS and Concentric are already loaded in the isolated preview. Use the Concentric checkbox to compare original and derived styles. The editor supports HTML fragments and inline CSS, not scripts, external stylesheets or remote assets.

### Declarative attributes

| Attribute | Purpose |
| --- | --- |
| `data-auto-radius` | Opt in; default contextual padding mode |
| `data-auto-radius="padding"` | Explicit contextual padding mode |
| `data-auto-radius="geometry"` | Measured border-box edge distances |
| `data-radius-root` | Stop source discovery at this ancestor, including square sources |
| `data-auto-radius="off"` | Exclude an element from declarative discovery |

| `data-radius-strategy="strict"` | Disable adaptive fallback. |
| `data-radius-strategy="preserve"` | Keep authored CSS. |
| `data-radius-min="8"` | Per-element minimum radius in CSS pixels; overrides the API minimum. Zero restores strict geometry. |

An explicit source remains a JavaScript API option. A minimum is a design constraint, not exact concentricity. Use component-specific design tokens (for example 8px for controls and 12px for cards), or zero for intentionally square corners. CSS overlap normalization may reduce the requested minimum on very small boxes. Avoid opting pills, avatars and joined controls into a uniform minimum unless intended. Invalid minimum attributes are reported in debug mode and the last owned or authored radius is retained.

## Reactivity and troubleshooting

ResizeObserver tracks border-box sizes; MutationObserver watches class/style/hidden/dir and radius data attributes, discovers new subtrees and unregisters removed targets. Window resize, font load, scroll in geometry mode and animation/transition end events schedule another frame. No polling. CSSOM edits, hover/focus, sibling repositioning, unobserved ancestor/shadow host changes, arbitrary CSS animations or media/container queries without a size change may require controller.refresh(). It schedules rather than synchronously measures.

For a separate open ShadowRoot or iframe document, start a separate controller inside it. Hidden, detached, fragmented, display:contents or unsupported geometry targets preserve authored or last-owned radius. Negative geometry insets, transforms, CSS zoom and non-round corner shapes are rejected in geometry mode. Padding mode uses computed local box sizes where available. Percentage, px and simple computed calc sums/differences are supported; min/max/clamp or other unresolved functions are not. CSS !important and animations can override normal inline values; debug reports observable conflicts. Never force !important. External inline edits stop library writes until detach/reattach; detach restores only still-owned longhands.

## Alternatives and standards

Custom properties and design tokens are simplest for static nested components. Tailwind concentric plugins are alternatives when the app already uses that utility ecosystem. Native nested-radius proposals are evolving; do not rely on support without testing. Concentric is for opt-in runtime DOM cases, not a universal replacement.

See [CSS Backgrounds & Borders § overlapping curves](https://drafts.csswg.org/css-backgrounds-3/#corner-overlap), [CSSWG nested-radius discussion](https://github.com/w3c/csswg-drafts/issues/7707), [MDN bounding rectangles](https://developer.mozilla.org/en-US/docs/Web/API/Element/getBoundingClientRect), [ResizeObserver](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver), and [React layout effects](https://react.dev/reference/react/useLayoutEffect).

## Performance

Run npm run benchmark. It measures elapsed time across initial registration and two animation frames for 10/100/500/1000 elements, including scheduling and layout. It is not a FPS, heap or isolated CPU benchmark. Record browser/host and repeat before comparing results.

For the isolated Electron smoke, see the repository's fixtures/electron README. Run the fixture using the pinned Electron dependency; it is not installed by the library.
