# 209 — Install Babylon.js

- **Spec:** [209-install-babylonjs.md](../feature-specs/14-babylon-bootstrap/209-install-babylonjs.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- `@babylonjs/core` and `@babylonjs/loaders` 9.31.0 (the npm `latest` on 2026-10-18), pinned exactly; `@babylonjs/inspector` 9.31.0 as a dev dependency (spec 211's Inspector check). No breaking changes to deal with: nothing used Babylon before.
- `src/game/main.ts` (`startGame`): a canvas in `#game`, an `Engine` (WebGL 2, antialiasing, `adaptToDeviceRatio`), the scene, the render loop (clears to the sky until a state adds a camera), resize with the window, and `stop()`. `src/main.ts` calls it. `src/game/game.css` makes the canvas fill the window.
- `eslint.config.js`: the `src/sim` boundary forbids `@babylonjs/**` instead of `phaser`.
- `vite.config.ts`: Babylon goes in its own chunks through `build.rolldownOptions.output.codeSplitting` (Vite 8 / rolldown; `manualChunks` is the old name). A plain group put all of Babylon, including the loaders and shaders it imports on demand, in one 3.97 MB chunk (930 KB gzipped); `entriesAware: true` keeps those lazy parts in their own small chunks.
- glTF loaders are registered with `registerBuiltInLoaders()` from `@babylonjs/loaders/dynamic` (each loader downloads only when needed). The static `import "@babylonjs/loaders/glTF"` put glTF 1 and every glTF 2 extension in the start-up bundle.

## Verified

- A cleared canvas at the window's size: in a headless Chromium (Playwright, SwiftShader WebGL 2) the canvas was 960 × 600 CSS pixels with a 960 × 600 drawing buffer, cleared to `#bfe3f5`; Babylon logged `Babylon.js v9.31.0 - WebGL2`.
- Lint boundary: a probe file in `src/sim` importing `@babylonjs/core/Engines/engine` failed with "src/sim must stay pure: it cannot import @babylonjs/core".
- `npm run build` sizes (2026-10-18): app code `index-*.js` 116.06 KB (34.74 KB gzipped); Babylon at start-up `babylon~index-*.js` 317.21 KB (74.93 KB gzipped); the rest of Babylon (loaders, shaders, materials loaded on demand) in about 360 small lazy chunks, 4.9 MB in all on disk, fetched only when used; the sim worker 256.35 KB. The Inspector is not in the build.
- `npm run typecheck`, `npm run lint`, `npm run build` pass.

## Notes

- No WebGPU (scope limit). The production build was also run (`vite preview`) and loads the crate the same way.
