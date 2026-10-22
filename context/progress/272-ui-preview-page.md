# 272 — UI Dev Preview Page

- Spec: [272-ui-preview-page.md](../feature-specs/19-ui-foundation/272-ui-preview-page.md)
- Status: 🟡 Built, waiting for the author's sign-off
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

`ui-preview.html` with `src/ui/preview/`: every component with sample data at `--ui-scale` 1 and 1.5, the three font families, all 47 icons in both tones, plain frames at three sizes, switches for the frame art and reduced motion, and one composed sample screen over a screenshot of the village (a clock and place name, an action bar of icon buttons, the inventory panel with six item slots, a held-open tooltip and a toast), at both scales. `npm run ui:preview` opens it; `npm run ui:options` opens the frame-style comparison.

## Verified

- ✅ The page loads in dev (Brave; no console errors) and is not in the production build: `dist` holds `index.html` only, and the unchosen fonts are not bundled.
- ⬜ The author signs off the sample screen before spec 273: **pending.** The screen is ready to review (`npm run ui:preview`); pictures of it are in `socials/19-ui-foundation/images/`.
- ✅ `npm run typecheck`, `npm run lint` and `npm run build` pass.

## Notes

The village backdrop is a screenshot of the game's own map from `tools/map-showcase` at 12:40 (`tools/ui-art/village-backdrop.jpg`).
