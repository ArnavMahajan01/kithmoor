# Phase 19 verification — 2026-10-22

Branch: `feature/19-ui-foundation`. Specs 258–272 built. No staging, commit, push or publication. One item is open: the author's sign-off of the preview page's sample screen (272) before spec 273.

## Decisions made with the author (2026-10-22)

- Display font: Fredoka (from Fredoka, Baloo 2, Nunito).
- Frame style: A "enamel and gem" (our own SVG), over B "lantern rim" (our own SVG) and C a recoloured Kenney UI Pack Adventure.
- Icons: game-icons.net (CC BY 3.0), recoloured to the palette.

## Implementation

- Preact 11.0.1, `@preact/signals` 2.11.3, `@preact/preset-vite` 2.10.6, `happy-dom` for component tests. `mountUi` mounts into `#ui`; `GameUiLink` lets the world state hand over the sim client and ask whether the movement keys are blocked. `src/game` never imports `src/ui`; the lint boundary rules now cover `.tsx`.
- Tokens, fonts (Fredoka, Atkinson Hyperlegible, JetBrains Mono, Latin woff2 from `@fontsource` 5.3.0), our frames and 47 recoloured icons (`tools/ui-art`, `npm run ui:art`), frame classes with a plain fallback, the signal store, the sim feed and hooks, and ten components (Panel, Button, Modal, Tabs, Toast, TextInput, Tooltip, Chip, Slot, Icon). The modal's and tabs' keyboard rules are plain functions (`trapTarget`, `tabTarget`).
- `ui-preview.html` (`npm run ui:preview`, with `?view=sample|components|icons` full-screen views), `tools/ui-art/options.html` (`npm run ui:options`) and the development-only `?uibench` test bench (`src/ui/dev-bench.tsx`).
- Docs: the `preact` and `game-ui` skills, two guides (`guides/19-ui-foundation/`), the guide story, two scenes and two walkthroughs (the walkthrough runs the real worker host, sim client and feed), the file map, `ui-context.md`, `architecture-context.md`, `code-standards.md`, `art-sources-3d.md`, `assets/CREDITS.md`. The guide map's code graph now reads `.tsx`.

## Checks

- `npm run typecheck`, `npm run lint` pass; `npm run format:check` is clean for every file this phase touched (78 other files already failed it before this phase: art notes and other earlier work, left as they were).
- Full Vitest suite: 256 files, 2,186 tests passed (`npm test -- --maxWorkers=4`). With the default worker count one run failed `navmesh.test.ts` (a bridge test, a 5 s timeout under load, the same flake the phase 18 record describes); it passes alone and with four workers. The new `src/ui` tests are 12 files and 83 tests; the guide map gained a `.tsx` code-graph test and a walkthrough test for each new guide. (The phase 18 record counted 245 files and 2,101 tests; other work in the tree changed the total as well, so the difference is not all this phase.)
- `npm run build` passes (the chunk-size warning remains). App entry 543.70 kB (147.59 kB gzip), up from 330.73 kB (114.73 kB gzip) at the end of phase 18; CSS 50.69 kB (7.75 kB gzip). `dist` holds `index.html` only (no preview page), the two unchosen font families are not in it, and `DevBench` is not in the JavaScript (only its few CSS rules are).
- `check-invariants`: no sim purity or boundary violations; `src/ui` and `src/game` import sim code as types only; no `fetch` outside `src/brain`.
- Real browser (headless Brave, Apple M4 Pro, Metal, `npm run dev`): on the running game `elementFromPoint` at the empty middle is the canvas and on the debug clock it is the panel; tokens read from the root; the preview page loads all eight font faces with 0 requests to any host but the local server and 94 icon images with none broken. Typing in a field (and an open modal) kept the player still: still-view change 0.48, W walking 15.18, typing 1.24, W after Esc 17.81, modal with S held 0.57 (mean pixel difference, one run). See the 270 record.
- Screenshots of the preview page's composed screen at scale 1 and 1.5 (2× display), the frames at three sizes, and with the art off (plain fallback) were inspected.

## Open

- The author's sign-off of the sample screen (272) before spec 273.
- Local social drafts (nothing published): article 29, T88–T90, R34, I14–I15 in `socials/19-ui-foundation/`, with four videos (two clips, landscape and vertical) made from a new template.
