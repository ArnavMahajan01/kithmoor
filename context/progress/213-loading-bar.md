# 213 — Loading Bar

- **Spec:** [213-loading-bar.md](../feature-specs/14-babylon-bootstrap/213-loading-bar.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- `src/game/loading-bar.ts` (`createLoadingBar`): an HTML panel over the canvas with a label and a bar; implements Babylon's `ILoadingScreen` and is set as `engine.loadingScreen` by the loading state, replacing Babylon's default screen; `setProgress`, `showError`, `dispose`; `role="progressbar"` with `aria-valuenow`.
- `src/game/loading-bar.css`: palette colours from `ui-context.md` (night-blue panel, steel border, gold track and fill, poppy red on error), declared locally until spec 261's `tokens.css`.
- The loading state fills it from `loadAssets`' progress and holds the full bar for 300 ms (`FULL_BAR_HOLD_MS`) before the world, so a one-asset load still shows it complete.

## Verified

- The bar fills during load: in the headless browser with the model request delayed 1.5 s, the bar showed 0% while loading, then 100%, then disappeared when the world entered. With one asset the fill moves in one step; it moves per finished asset.
- On a missing asset it shows the error in red (see 212).
- `npm run typecheck`, `npm run lint`, `npm run build` pass.

## Notes

- No art (scope limit). Byte-level progress inside one large file is not available from `AssetsManager` container tasks; revisit when the village `.glb` is big enough to need it (219).
