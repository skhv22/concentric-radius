# Concentric — Automatic Border Radius Engine

Concentric is a framework-agnostic TypeScript utility for nested CSS border radii. It derives child corners from the measured radius, padding, borders or position of a rounded ancestor.

**Status:** development preview (0.1.0); not yet published on npm.

![Repeated radius compared with geometry-derived nested radius at a 20px inset](docs/images/radius-comparison.png)

## Quick start

Until the first package release, clone this repository and run `npm ci && npm run build`. Import from the built ESM entry point. To use it in another project, run `npm pack` here and `npm install /path/to/concentric-radius-0.1.0.tgz` there.

```html
<div style="border-radius:24px;padding:12px">
  <button data-auto-radius>Save</button>
</div>
<script type="module">
  import { startAutoRadius } from './dist/index.js';
  const controller = startAutoRadius();
  // controller.disconnect() when the application is torn down
</script>
```

- **Adaptive strategy** (default): restores original CSS corners when the geometric radius is exhausted. Use `data-radius-strategy="strict"` for exact derivation or `data-radius-strategy="preserve"` to retain authored CSS.
- **Padding** (default): subtracts source border and padding per edge. A contextual rule, even for controls far from a corner.
- **Geometry**: `data-auto-radius="geometry"` subtracts measured border-box edge distances. Requires contained, untransformed, single-box geometry.
- Both modes resolve four physical elliptical corners, percentages and simple linear `calc()`, with CSS overlap normalization.

Use `startAutoRadius(root, options)` for declarative discovery, `attachAutoRadius(element, options)` for an individual element, or `useAutoRadius(options)` from the optional React entry point. The pure `core` entry point has no DOM dependency.

[Bootstrap demo](https://skhv22.github.io/concentric-radius/) · [Editable playground](https://skhv22.github.io/concentric-radius/playground.html) · [Geometry lab](https://skhv22.github.io/concentric-radius/lab.html) · [Guide and API](docs/guide.md) · [Architecture](docs/architecture.md) · [Acceptance evidence](docs/acceptance.md) · [Contribution guide](CONTRIBUTING.md)

Run `npm run build:docs` to build the interactive demo and static docs into `site/`. Browser support is subject to the acceptance matrix; see the guide for limitations. MIT licensed.
