# Acceptance checklist — 2026-12-26

Local environment: Linux x86_64, Node 24.24.0, npm 11.21.3, Chromium 158 (headless serverless build), Firefox 162 (Playwright).

- [x] TypeScript build and typecheck, ESLint; npm test (4 focused unit tests).
- [x] Browser suite: 3/3 Chromium and 3/3 Firefox. Contextual and geometry offsets, nested dependencies, hidden targets, percentage radii, dynamic discovery, shadow DOM, ownership and transformed/outset cases.
- [ ] WebKit: browser installed but launch blocked by missing libgtk-4-1 and libgraphene-1.0-0. CI installs dependencies.
- [x] npm pack and clean fixture ESM imports of all four entries; SSR without DOM.
- [x] Static docs and playground build.
- [ ] React hydration/Strict Mode and isolated Electron integration.
- [ ] Reviewed screenshot baseline and wider edge-case validation (RTL, scrolling, reparenting, cascade, iframe).
- [ ] Comparative pooled/per-node performance and memory analysis.
- [ ] Published Pages and npm registry release; separate from source implementation.

Initial registration benchmark (one run, observe:false, two animation frames, all outputs correct):

| Targets | Elapsed ms |
| --- | ---: |
| 10 | 5.2 |
| 100 | 32.9 |
| 500 | 32.5 |
| 1000 | 36.3 |

These are frame-inclusive timings, not CPU or FPS measurements. No memory measurements or per-node comparison were made.

Commands: npm run typecheck; npm run lint; npm test; npm run test:pack; npm run build:docs; CHROMIUM_PATH=/tmp/chromium npm run test:browser; npx playwright test --project=firefox; CHROMIUM_PATH=/tmp/chromium npm run benchmark. For standard installations omit CHROMIUM_PATH and install browsers with npx playwright install --with-deps.
