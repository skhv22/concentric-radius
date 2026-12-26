# Acceptance checklist — 2026-12-26

Verification: [GitHub Actions run 51958579606](https://github.com/skhv22/concentric-radius/actions/runs/51958579606), commit 9afb4ee. Local environment Linux x86_64, Node 24.24.0, npm 11.21.3; Chromium 158 and Firefox 162.

- [x] TypeScript build and typecheck, ESLint; npm test (4 focused unit tests).
- [x] Browser suite: 12/12 across Chromium, Firefox and WebKit in CI. Contextual and geometry offsets, nested dependencies, hidden targets, percentage radii, dynamic discovery, shadow DOM, ownership and transformed/outset cases.
- [x] React hydration and Strict Mode in each browser; clean fixture SSR render.
- [x] Electron 45.8.2 / Chromium 156 renderer smoke. CI uses --no-sandbox solely for the trusted local fixture; production sandbox verification is not claimed.
- [x] npm pack and clean fixture ESM imports of all four entries. Zero npm audit vulnerabilities in CI.
- [x] Static docs and playground build; manually exercised playground mode/offset, reviewed generated comparison image. [Pages deployment succeeded](https://github.com/skhv22/concentric-radius/actions/runs/51959040087); [live playground](https://skhv22.github.io/concentric-radius/) verified.
- [ ] Reviewed automated screenshot regression baselines and wider edge-case validation (RTL, scrolling, reparenting, cascade, iframe).
- [ ] Comparative pooled/per-node performance and memory analysis.
- [ ] npm registry release and trusted publisher configuration; separate from source implementation.

CI packed artifact: 15,204 bytes compressed, 59,357 unpacked. Unbundled emitted JS gzip (individual files): core 1,317 B, dom 4,683 B, index 107 B, react 385 B. These are not tree-shaken bundler measurements.

Initial registration benchmark (one run, observe:false, two animation frames, all outputs correct):

| Targets | Elapsed ms |
| --- | ---: |
| 10 | 7.6 |
| 100 | 35.2 |
| 500 | 40.1 |
| 1000 | 47.9 |

These are frame-inclusive timings, not CPU or FPS measurements. No memory measurements or per-node comparison were made.

Commands: npm run typecheck; npm run lint; npm test; npm run test:pack; npm run build:docs; CHROMIUM_PATH=/tmp/chromium npm run test:browser; npx playwright test --project=firefox; CHROMIUM_PATH=/tmp/chromium npm run benchmark. For standard installations omit CHROMIUM_PATH and install browsers with npx playwright install --with-deps.

## Playground integration

Two additional browser scenarios exercise the built Pages output: nested plain HTML settings (radius and padding changes, zero-radius boundary, interactive checkbox and mobile layout) and actual Bootstrap 5 cards (contextual vs. geometric offset, baseline isolation, switches and mobile layout). Both passed locally in Chromium and Firefox. The CI browser matrix also runs these scenarios.

The playground controls now cover individual target opt-in/out, all-target removal and restoration, recalculation of descendants, copied markup, light/dark styling and real form reset. Verified the same two scenarios in Chromium and Firefox, with desktop and mobile visual review.

The Bootstrap demo is now the sole UI showcase. The two browser scenarios cover independent card padding, selected target transfer into the HTML editor, live custom CSS and markup, comparison with the engine disabled, reset, and removal of scripts, navigation metadata and external resource attributes in the sandboxed preview. Chromium and Firefox verified locally.
