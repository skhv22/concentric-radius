# Electron compatibility
This isolated smoke test launches a sandboxed renderer with nodeIntegration disabled, loads the React hydration fixture, verifies the derived radius and unmounts. No dependency on Nocturra or production data.

From the repository root, run npm ci && npm run build, then npm exec --yes --package=electron@45.8.2 -- electron fixtures/electron/main.cjs. On headless Linux prefix the command with xvfb-run -a. The Electron version is pinned for reproducible CI, not a supported-version guarantee.

GitHub-hosted Linux runners may lack a configured Chromium SUID helper. CI alone uses --no-sandbox for this trusted, local-only fixture. This is not a production Electron setting; the renderer explicitly requests sandboxing and the local command does not disable it.
