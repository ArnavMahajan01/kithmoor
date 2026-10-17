# 209 — Install Babylon.js

Add the 3D engine.

## Implementation

1. Install `@babylonjs/core` and `@babylonjs/loaders` at the same version (check the current stable version and its breaking changes first). Other `@babylonjs/*` packages are added by the specs that need them, always at the same version.

2. Create `src/game/main.ts` that creates a `<canvas>` inside `#game`, an `Engine` with antialiasing, and an empty `Scene` with a camera and one light, and runs the render loop. Resize the engine with the window.

3. In `eslint.config.js`, the `src/sim` boundary that forbids `phaser` now forbids `@babylonjs/**` instead.

## Scope Limits

- no states yet beyond an empty scene
- no WebGPU yet (WebGL 2 only; WebGPU is an option for later)

## Check When Done

- a cleared canvas renders at the window's size
- `npm run build` shows the Babylon code split from the app code, and the bundle size is recorded in the progress record
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
