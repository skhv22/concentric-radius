# Architecture decisions

## Independent geometry core
CSS Backgrounds & Borders defines a single global overlap factor; normalize source and target. Physical corners avoid writing-mode ambiguity. Zero-axis output is serialized as a square. See https://drafts.csswg.org/css-backgrounds-3/#corner-overlap.

## Conservative geometry
Bounding client rectangles are viewport-relative border-box bounds, not arbitrary transformed corner geometry (MDN, getBoundingClientRect). Reject transform/individual transform/zoom/perspective contexts in geometry mode. Use computed local dimensions in contextual mode.

## Root registry
One weakly registered runtime per root; shared ResizeObserver and MutationObserver, ref-counted ancestor subscriptions, dirty batch ordered by DOM depth, cached reads and deferred writes. Ancestor containment prevents cycles by construction. A broad style-root observer filters mutations and scans only inserted subtrees. Relevant ancestors, not a document-wide selector rescan, determine invalidation. Debug logging rather than a new diagnostic event API keeps v0.1 small. Explicit refresh is the escape hatch.

## Distribution
ESM-only entries with TypeScript declarations; optional React peer, zero core/runtime dependencies. npm trusted publishing uses short-lived OIDC credentials on GitHub-hosted runners: https://docs.npmjs.com/trusted-publishers/. Publishing is gated by a manually dispatched workflow and an environment. Package registry check on 2026-12-26 returned E404 for concentric-radius; that is not a reservation. Recheck before publishing.

Research on 2026-12-26: CSSWG issue 7707, CSS border overlap spec, MDN rectangle and observer docs, npm trusted publishing docs. Tailwind-centric alternatives include tailwindcss-concentric and Ariakit's frame utilities; their APIs are not the same as DOM geometry measurement. No superiority or search ranking claim.

## Repository setup (maintainer)
The repository description is configured:
A geometry-driven CSS border radius engine for modern UI and design systems. Automatically calculates concentric and nested corner radii from parent geometry, padding, borders, and spacing. Reactive, framework-agnostic, and built with TypeScript.

Topics configured: border-radius, concentric-radius, nested-border-radius, css, typescript, design-system, ui, frontend, react, dom-manipulation, web-development, responsive-design.

Pages uses GitHub Actions; the Documentation workflow deploys on changes to source/docs and is manually dispatchable. configure-pages provides the actual base URL for canonical URLs, sitemap and robots configuration. Configure the npm environment with a reviewer and npm trusted publisher for skhv22/concentric-radius, workflow release.yml, environment npm; bootstrap the package on npm if needed before using OIDC. Dispatch publication on a matching version tag only after acceptance. No tag or publication has been performed.
