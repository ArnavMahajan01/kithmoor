# The Babylon.js Bootstrap: Overview

Covers: specs 207–215 (the whole `14-babylon-bootstrap` phase). Folder: [src/game/](../../src/game). Last updated: 2026-10-18 (crate → village, spec 219).

## In one paragraph

The game now has a screen. [src/main.ts](../../src/main.ts) calls `startGame`, which puts a canvas in the page, makes a **Babylon.js engine** (WebGL 2, antialiased) and one **scene**, and runs the render loop. What the game does is split into named **states**: **boot** says what it is running on, **loading** loads every model in the **asset manifest** while a **loading bar** fills, and **world** starts the **sim worker** through the sim client from phase 13, waits for `ready`, and builds the scene. At the end of this phase that scene was a camera, a sky-blue light and a test crate (since spec 219 it is the village under an overview camera, see [15-maps](../15-maps/02-the-village-in-the-game.md)); the snapshots the worker sends four times a second are received and kept, not drawn. Every heavy rendering cost has a **graphics setting**, because the villagers' language model may share the same graphics card. The phase also chose the **starter 3D packs**: four free Kenney kits, all CC0.

## The picture

```
 index.html #game ─▶ startGame (src/game/main.ts)
                       canvas · Engine (WebGL 2) · Scene (sky #bfe3f5, PBR Neutral tone mapping)
                       configureEngine / configureScene (config.ts, graphics-settings.ts)
                       render loop: scene.render() once a camera exists, else clear to the sky
                       │
                       state machine (states/state-machine.ts), one state at a time
                       │
   boot ──▶ loading ───────────────────────────▶ world
   says     loadAssets(MANIFEST) with Babylon's    createSimClient ─▶ start ─▶ ready
   what     AssetsManager ─▶ AssetStore by key     camera + light + the crate (the village since 219)
   it runs  loading bar fills; an error names       onSnapshot: keep the newest (not drawn yet)
   on       the asset's key and url                exit: listeners off, worker stopped, nodes disposed
                                                    │
                                     sim worker (13): world, minds, brain, 100 ms loop
```

## What each spec added

| Spec | What | Guide |
|---|---|---|
| 207 | The `babylonjs` skill: deep imports, side-effect imports, thin states, disposal, the shared GPU, the Inspector | (`.claude/skills/babylonjs`) |
| 208 | The `asset-licensing` skill: free assets only, where packs and edited copies go, credits | (`.claude/skills/asset-licensing`) |
| 209 | Babylon.js 9.31.0 installed; `startGame`: the canvas, engine, scene, render loop and resize; the `src/sim` lint boundary now forbids `@babylonjs/**` | [01](01-engine-states-and-assets.md) |
| 210 | `config.ts` (clear colour, antialiasing, frame cap, tone mapping, exposure) and `graphics-settings.ts` (shadows, grass, post-processing, render scale; Low / Medium / High) | [01](01-engine-states-and-assets.md) |
| 211 | Game states: boot, loading, title, world, and the state machine | [01](01-engine-states-and-assets.md) |
| 212 | The asset manifest and loading with Babylon's `AssetsManager` into asset containers | [01](01-engine-states-and-assets.md) |
| 213 | The loading bar, in place of Babylon's own loading screen | [01](01-engine-states-and-assets.md) |
| 214 | The starter packs: Kenney Fantasy Town Kit, Nature Kit, Survival Kit and Mini Characters (CC0) in `assets/third-party/` | [01](01-engine-states-and-assets.md#the-starter-packs) |
| 215 | The world state starts the sim client and waits for `ready`; the client lives on the state's services | [01](01-engine-states-and-assets.md) |

## What changed outside `src/game`

- **[src/main.ts](../../src/main.ts)** starts the game instead of only logging a line.
- **[vite.config.ts](../../vite.config.ts)** puts Babylon's code in its own `babylon~…` chunks, apart from the game's code (an "entries-aware" group, so the loaders and shaders Babylon fetches on demand stay in their own small chunks).
- **[eslint.config.js](../../eslint.config.js)**: `src/sim` may not import `@babylonjs/**` (it used to name `phaser`).
- **`assets/`**: the four packs in `assets/third-party/`, the test crate in `assets/art/props/`, and `assets/CREDITS.md`.

## What isn't built yet

- **Nothing from the simulation is drawn.** The village scene (phase 15), the player (16), villagers (17) and objects (18) come next; snapshots are already arriving for them.
- **The title screen** is named but not in the flow; the game goes boot → loading → world.
- **No settings menu.** The graphics settings are constants (Medium); in dev, `?graphics=low|medium|high` and `?scale=0.25…1` in the page address change them (phase 26 adds the menu).
- **No lighting or post-processing to speak of**: one hemisphere light. Sun, shadows and the look come with spec 220.
- **The packs are unmodified.** They are about 1 unit to 2.5 metres, not 1 to 1, and use Kenney's colours; scaling and recolouring to the Meadow palette come with the village map (218).

## File map

| File | What it does |
|---|---|
| [main.ts](../../src/game/main.ts) | `startGame`: canvas, engine, scene, states, render loop, resize, the dev Inspector key; `DEFAULT_START` |
| [config.ts](../../src/game/config.ts) | `RENDER_CONFIG`, `configureEngine`, `configureScene`, `applyRenderScale`, `colorFromHex` |
| [graphics-settings.ts](../../src/game/graphics-settings.ts) | `GraphicsSettings`, `GRAPHICS_PRESETS`, `graphicsSettings`, `graphicsFromQuery`, `clampRenderScale` |
| [states/game-state.ts](../../src/game/states/game-state.ts) | `GameState`, `GameContext`, `StateName` |
| [states/state-machine.ts](../../src/game/states/state-machine.ts) | `createStateMachine` |
| [states/boot-state.ts](../../src/game/states/boot-state.ts), [loading-state.ts](../../src/game/states/loading-state.ts), [title-state.ts](../../src/game/states/title-state.ts), [world-state.ts](../../src/game/states/world-state.ts) | The four states; `WorldServices` |
| [assets/manifest.ts](../../src/game/assets/manifest.ts) | `MANIFEST`, `AssetEntry`, `duplicateKeys` |
| [assets/load-assets.ts](../../src/game/assets/load-assets.ts) | `loadAssets`, `AssetLoadError`, `describeAssetFailure` |
| [assets/asset-store.ts](../../src/game/assets/asset-store.ts) | `createAssetStore`: loaded assets by key |
| [assets/instantiate.ts](../../src/game/assets/instantiate.ts) | `instantiateModel`: a copy of a model in, and out again |
| [loading-bar.ts](../../src/game/loading-bar.ts), [loading-bar.css](../../src/game/loading-bar.css) | `createLoadingBar` |
| [game.css](../../src/game/game.css) | The page around the canvas |
| [dev/inspector.ts](../../src/game/dev/inspector.ts) | F8 toggles the Babylon Inspector (dev only) |
| [test-context.ts](../../src/game/test-context.ts) | `testGame`, `inProcessWorker`: a GPU-free game for tests and walkthroughs |

Tests sit next to the files: `config.test.ts`, `graphics-settings.test.ts`, `states/state-machine.test.ts`, `states/world-state.test.ts` (the real worker host behind the real client: ready, snapshots, disposal) and `assets/load-assets.test.ts` (a 404 for every request names each key and url).
