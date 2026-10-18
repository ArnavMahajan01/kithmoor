# The Engine, the States and the Assets

Covers: specs 209–215. Files: [src/game/](../../src/game). Last updated: 2026-10-18.

This guide follows the game from the page loading to the world running: how the engine is made and configured, how the states take turns, how models are listed and loaded, and how the world state reaches the simulation. Read [the worker bridge](../13-worker-bridge/01-worker-and-client.md) first for the sim client.

## Starting the game

[src/main.ts](../../src/main.ts) finds `#game` in [index.html](../../index.html) and calls `startGame` ([src/game/main.ts](../../src/game/main.ts)). It:

1. Adds a `<canvas>` to `#game`. [game.css](../../src/game/game.css) makes it fill the window; `#game` is also where HTML over the canvas goes (the loading bar now, speech bubbles later).
2. Makes a Babylon `Engine` on it: WebGL 2, antialiasing from `RENDER_CONFIG.antialias`, and `adaptToDeviceRatio` so a high-density screen is drawn sharp.
3. Applies the engine settings (`configureEngine`) and makes **one `Scene`** with the scene settings (`configureScene`).
4. Builds the four states around a `GameContext` (below) and starts the state machine at `boot`.
5. Runs the render loop. Until a state adds a camera there is nothing to draw, so the loop just clears to the sky colour.
6. Resizes the engine with the window. `stop()` undoes all of it (used by nothing yet; tests and hot reload later).

Babylon is imported from deep paths (`@babylonjs/core/Engines/engine`, never `@babylonjs/core`), so the build only includes what is used. The build puts it in its own chunks: about 317 KB of Babylon (75 KB compressed) at start-up beside about 116 KB of the game's own code, and Babylon's glTF loader and shaders in small chunks fetched only when a model needs them (`registerBuiltInLoaders` from `@babylonjs/loaders/dynamic`).

## How the game renders

Two files, so nobody has to look for a setting:

- **[config.ts](../../src/game/config.ts)**: what never changes per player. `RENDER_CONFIG` holds the clear colour (the Meadow sky fill `#bfe3f5`), antialiasing, a frame cap (none), and the image-processing step: Khronos PBR Neutral tone mapping (ACES until spec 220, which found it greyed the sky and dulled the palette), exposure 1, contrast 1.1. `configureScene` copies them onto a scene; `colorFromHex` turns a palette colour into Babylon's `Color4`.
- **[graphics-settings.ts](../../src/game/graphics-settings.ts)**: every *switchable cost*. The villagers' model may run on the player's own graphics card, so each heavy effect has a setting and a cheap value: shadow quality (`off` to `high`), grass density (0–1), post-processing on/off, ambient occlusion on/off (added by spec 220, on for High only), and the render scale. What each one does is in [light and the look](../15-maps/03-light-and-the-look.md). `GRAPHICS_PRESETS` has a Low, Medium and High value for each; the game uses Medium until the settings menu (phase 26). In the dev server, `?graphics=low` or `?scale=0.5` in the page address picks them (`graphicsFromQuery`).

**Render scale** is the one already used. The canvas keeps the window's size; the engine draws only a fraction of its pixels and the browser scales the picture up, so a lower scale is blurrier but never smaller or stretched. In Babylon that is the *hardware scaling level*, the inverse of the scale (`applyRenderScale`: scale 0.5 → level 2). At `?scale=0.25` on a 960 × 600 window the drawing buffer is 240 × 150.

## The states

A **state** ([game-state.ts](../../src/game/states/game-state.ts)) is a screen with a name, an `enter()` that builds what it needs and an `exit()` that disposes all of it: meshes, materials, textures, observers, listeners, DOM. States stay thin; later they will put together systems (camera, village, actors, bubbles, input) that live in their own modules.

Everything a state needs comes in a **`GameContext`**, never from a global: the engine, the shared scene, the overlay element, a logger, the graphics settings, the manifest, the asset store, a function that makes the sim client, the world to start (seed and mystery), and `go(name)` to switch state.

All states draw into **one scene**. Spec 211 allows a state to reuse a scene, and sharing it lets the models that loading loads (which belong to a scene) outlive the loading state. Each state still disposes what *it* added.

The **state machine** ([state-machine.ts](../../src/game/states/state-machine.ts), `createStateMachine`) runs one state at a time: it exits the current state, enters the next, and logs both (`enter boot`, `exit boot`, `enter loading`, …). Each `go` is chained behind the one that is running, so a state can ask to switch from inside its own `enter` and the switch simply waits for that `enter` to finish. (So a state must not *await* its own `go`: it would wait for itself.) A state whose `enter` throws is logged and the machine keeps working.

| State | Enter | Exit |
|---|---|---|
| **boot** ([boot-state.ts](../../src/game/states/boot-state.ts)) | Logs the engine (`WebGL2 (WebGL 2), render scale 1`) and goes to loading | Nothing to undo |
| **loading** ([loading-state.ts](../../src/game/states/loading-state.ts)) | Shows the loading bar, loads the manifest; on success holds the full bar for 300 ms (`FULL_BAR_HOLD_MS`) and goes to world; on failure shows the error and stays | Removes the bar |
| **title** ([title-state.ts](../../src/game/states/title-state.ts)) | Nothing yet; not in the flow | — |
| **world** ([world-state.ts](../../src/game/states/world-state.ts)) | Starts the sim (below), then adds the village, a fixed overview camera and a hemisphere light (the crate until spec 219; see [the village in the game](../15-maps/02-the-village-in-the-game.md)) | Removes listeners, stops the worker, disposes every node it made |

## The asset manifest and loading

**[manifest.ts](../../src/game/assets/manifest.ts)** is the one list of what to load. Each `AssetEntry` has a `key` (how the game asks for it), a `kind` (`model`, `texture`, `environment` or `audio`) and a `url`. Urls are *imported* (`import villageUrl from "…/village.glb?url"`), so Vite copies the file into the build with a content hash. The first entry was the test crate; since spec 219 the only entry is the village (`assets/maps/village.glb`). `duplicateKeys` finds two entries under one key.

Models are **self-contained `.glb` files**. The Kenney packs keep their texture in a separate `Textures/colormap.png` beside the model, which a hashed production build would lose, so the crate went through glTF Transform (`gltf-transform copy`), which embeds the texture, into `assets/art/props/crate.glb` ([NOTES.md](../../assets/art/props/NOTES.md)). Every model the game uses will be made the same way.

**[load-assets.ts](../../src/game/assets/load-assets.ts)** (`loadAssets`) gives every entry to Babylon's `AssetsManager`: models as container tasks (the model is loaded into an `AssetContainer`, not into the scene), textures and environments as texture tasks, audio as raw bytes. As each finishes it goes into the **asset store** ([asset-store.ts](../../src/game/assets/asset-store.ts)) by key, and the progress callback gets the fraction finished. Babylon's own loading screen is switched off.

When an asset fails, its key, kind, url and reason are collected. At the end, `loadAssets` rejects with an `AssetLoadError` listing every failure in manifest order, one line each:

```
Could not load model "crate" from /assets/art/props/crate.glb: Unable to load from /assets/art/props/crate.glb: Not Found
```

Anything else that goes wrong inside the manager (in a test without a network API, for example) is passed on as it is, never swallowed.

A loaded model is used with **`instantiateModel`** ([instantiate.ts](../../src/game/assets/instantiate.ts)): it puts a copy of the container's meshes into the scene and gives back a `dispose()` that takes it out again. The copies *share* the container's materials and textures (one material for many villagers is cheaper), and Babylon adds those to the scene when a copy is made. So taking a copy out disposes the copy's own nodes, skeletons and animation groups, but only *removes* the shared material from the scene; disposing it would break the next copy. The world state's test checks the scene is back to empty (meshes, lights, cameras, transform nodes, materials, textures) after `exit`, and that the world can be entered again.

## The loading bar

**[loading-bar.ts](../../src/game/loading-bar.ts)** (`createLoadingBar`) is an HTML panel over the canvas, styled with the palette from `ui-context.md` ([loading-bar.css](../../src/game/loading-bar.css): night-blue panel, gold track and fill, poppy red on error). It implements Babylon's `ILoadingScreen`, and the loading state sets it as `engine.loadingScreen`, so nothing else can show Babylon's own loading screen. `setProgress` fills it; `showError` puts the message in place of the label and turns the fill red. The fill moves per finished asset; with one asset (the village) it goes from 0 to 100% and stays full for 300 ms.

## The world state and the simulation

**[world-state.ts](../../src/game/states/world-state.ts)** (`createWorldState`) is where the game meets the simulation:

1. It makes the sim client with `context.createSimClient()` (the real one starts the worker from [sim-worker.ts](../../src/bridge/sim-worker.ts)).
2. It listens for snapshots (keeping only the newest, and logging the first) and errors, then calls `start(context.start)` and waits for `ready`.
3. If the state was left while the worker was starting, it builds nothing. Otherwise it stores the client, `ready` and the newest snapshot on a **`WorldServices`** object held by the state (spec 215: not a global), and builds the scene.

In the browser the console then reads:

```
[state] enter world
[bridge] brain ready: provider mock, model mock
[game] sim ready: seed 1, 3 villagers, model mock
[game] first snapshot: day 1
```

Snapshots are not drawn yet. The village scene ([15](../15-maps/00-overview.md)) gives each place a position, and the actors and objects in the snapshot will be drawn there (16–18). Anything the player does will go back as a `PlayerCommand` through `sim.send(...)`; the game never changes the world itself.

## The Inspector (dev only)

In the dev server, **F8** shows or hides the Babylon Inspector ([dev/inspector.ts](../../src/game/dev/inspector.ts)): the scene's nodes, materials and textures, every setting (the tone mapping and exposure from `config.ts` show there), and frame statistics. It is loaded with `import()` behind `import.meta.env.DEV`, so it is not in the production build. Use it to check that a state leaves nothing behind and what an effect costs.

## Testing without a graphics card

Vitest runs in Node, which has no WebGL. Babylon's **`NullEngine`** runs scenes, meshes and states without drawing, so the states and the asset store are tested there. [test-context.ts](../../src/game/test-context.ts) (`testGame`) gives a context with a `NullEngine`, the shared scene, and a sim client connected to the real worker host running in the same thread (`inProcessWorker`), stepped by hand. Drawing, the loading bar and real file loading are checked in a browser (see the 209–213 progress records).

## The starter packs

Spec 214 chose the 3D models to start from ([art-sources-3d.md](../../context/art-sources-3d.md)). All four are by Kenney, CC0, in one style, kept unmodified in `assets/third-party/` with their licence file and a `SOURCE.md` (download page, date, licence on the day, which folders were kept), and listed in [assets/CREDITS.md](../../assets/CREDITS.md):

| Pack | For | Models |
|---|---|---|
| `kenney-fantasy-town-kit` | Buildings and village pieces: walls, roofs, doors, fences, stalls, a watermill, a cart | 167 |
| `kenney-nature-kit` | Trees, rocks, grass, flowers, paths, bridges | 329 |
| `kenney-survival-kit` | Props: barrels, boxes, tools, a campfire | 80 |
| `kenney-mini-characters` | Villagers: 12 rigged characters with 32 animations (idle, walk, sprint, sit, pick-up, emote-yes, emote-no, interact, …) | 26 |

Measured with Babylon's loader: the kits share one scale, but it is about **1 unit to 2.5 metres** (a wall piece is 1.0 tall, a villager 0.78, a barrel 0.34), so the copies made for the village will be scaled ×2.5 at spec 218. A villager's walk animation plays in the Babylon Sandbox. There is no wave animation; `emote-yes` and `interact-right` stand in for talking and waving until a later spec adds one.
