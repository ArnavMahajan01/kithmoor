Covers: 258–264, 262b, 262c
Last updated: 2026-10-23

# The overlay's foundation

The game is drawn in 3D, but everything the player reads and clicks (the clock, the inventory, the journal, a dialogue box) is HTML laid over the canvas. This phase builds the ground that layer stands on, and no screen yet: how it is mounted, how it looks, where its state lives, and how it sees the village. Phase 20 onward builds the HUD and panels on it. The pieces you can put on the screen are in [the next guide](01-components-and-preview.md).

## The picture

```
 index.html:   #game (the canvas)        #ui (the overlay, over it)
                  ▲                          ▲
 src/main.ts ──── startGame(host, { ui }) ── mountUi(uiHost)
                  │                          │
 world state ─────┴── GameUiLink ───────────┤   setSimClient(client)  → the sim feed → hooks → components
                                              └   inputBlocked()       ← the movement keys ask this
```

`src/main.ts` is the one place the game and the overlay meet. It makes the overlay with [mountUi](../../src/ui/mount.tsx#mountUi) and hands the game a small link (`GameUiLink`, in [game-state.ts](../../src/game/states/game-state.ts)). That way `src/game` never imports `src/ui`, and the game runs fine without an overlay (tests, the dev tools). The world state gives the overlay its sim client once the world is ready and takes it back when the world ends, and the movement input asks `inputBlocked()` before it reads a key.

## Mounting (260)

[mountUi](../../src/ui/mount.tsx#mountUi) puts one element, `.ui-root`, inside `#ui`, renders the app into it, and returns a handle. The root fills the screen but has `pointer-events: none`: a click goes through to the world unless it lands on something that takes it back (a panel, a button, a modal backdrop; listed in [components.css](../../src/ui/styles/components.css)). The app ([app.tsx](../../src/ui/app.tsx)) now holds the live HUD and toast stack, plus the optional development bench. Preact 11 does the rendering, with the Vite preset (`preact()` in `vite.config.ts`) for the JSX transform and hot reload.

The root also follows two settings: `--ui-scale` (below) and the reduced-motion class. Both are read inside an `effect`, so changing the signal changes the page.

## Tokens (261)

[tokens.css](../../src/ui/styles/tokens.css) holds every colour from the table in `context/ui-context.md` as a CSS custom property, plus radii, border widths, icon sizes, spacing, shadows, motion lengths and layer numbers. A test reads the table straight out of `ui-context.md` and compares each value, so the two cannot drift. No component writes a hex colour; a test checks that too.

Sizes are written `calc(12 * var(--u))` where `--u` is `1px * var(--ui-scale)`. One number scales the whole overlay and nothing blurs, because the frames are vector. That number comes from [uiScaleFor](../../src/ui/styles/scale.ts#uiScaleFor): 1 at 1280 × 720, growing with the smaller side of the window up to 1.25, multiplied by the player's text-scale setting (0.9 to 1.4), and clamped to 0.85–1.5. It is O(1) and rounded so the same window gives the same string.

## Fonts (262)

Three self-hosted families, all under the SIL Open Font License, as `woff2` in `assets/fonts/` (each folder keeps its licence): **Fredoka** for titles, labels and HUD numbers, **Atkinson Hyperlegible** for anything long (dialogue, journal, inspector), **JetBrains Mono** for debug text. [fonts.css](../../src/ui/styles/fonts.css) declares the faces (Latin subset) and `tokens.css` names them `--font-display`, `--font-reading` and `--font-mono`. Nothing comes from a CDN, so the desktop build works offline. Fredoka was picked from Fredoka, Baloo 2 and Nunito by looking at them side by side in the preview page.

## Art: frames and icons (262b)

The look is drawn, not boxed. Our own frames are made by [tools/ui-art](../../tools/ui-art/build.ts) (`npm run ui:art`) as SVG into `assets/art/ui/`: night-blue **ink** panels with a bevelled gold band, rivets and a gem, and butter **parchment** with a stitched leather edge, plus modal, button, slot, tab and chip frames. Only the trim is drawn. The fill, shadow and radius are CSS. Three styles were tried on the same inventory panel over the village (`npm run ui:options`): the author chose "enamel and gem". The icons are 47 game-icons.net icons (CC BY 3.0), recoloured to the palette by [icons.ts](../../tools/ui-art/icons.ts), as a gold set for ink panels and a dark-brown set for parchment. Code asks for an icon by name through [iconUrl](../../src/ui/icons.ts#iconUrl); the names are a type in `icon-names.ts`, written by the same script. Sources and licences: `assets/art/ui/README.md`, `assets/third-party/ui/README.md` and `assets/CREDITS.md`.

## Frame styles (262c)

[frames.css](../../src/ui/styles/frames.css) has one class per frame (`frame-ink`, `frame-parchment`, `frame-button`, `frame-button-pressed`, `frame-slot`, `frame-tab`, `frame-chip`, `frame-modal`, and `frame-gem` for the jewel on top). Each uses the SVG as a `border-image`: the four corners keep their shape, and the middle of each edge stretches, so one small file serves any size. A slice of 28 units is drawn at the 14 px panel radius.

The art rules all sit under `.ui-art`. [enableFrameArt](../../src/ui/styles/frame-art.ts#enableFrameArt) loads one frame and adds the class to the root when it arrives. Without it (a missing file, a test, a first build) the same classes are the plain border and radius from `ui-context.md`, so nothing becomes a transparent box.

## State (263)

[state.ts](../../src/ui/state.ts) is the overlay's own memory as signals: the open panel, the selected villager, whether a text field has focus, how many modals are open, the toast list, and the text-scale and reduced-motion settings. [createUiStore](../../src/ui/state.ts#createUiStore) makes one (tests make their own; the app uses `ui`). A component that reads `signal.value` while rendering re-renders when it changes, with no hook. **No game truth lives here.** A toast queue shows the first three and holds the rest; dismissing one lets the next in. `inputBlocked()` is true while a text field has focus or a modal is open.

## Seeing the sim (264)

The overlay gets the village from [createSimFeed](../../src/ui/sim-feed.ts#createSimFeed): one subscription per sim client that keeps the newest render snapshot and the set of thinking villagers as signals, passes event batches to listeners, and forwards player commands. It asks for a snapshot the moment it starts, so a late mount is not blank. [sim-context.tsx](../../src/ui/sim-context.tsx) puts the feed in a Preact context and offers four hooks: `useSnapshot()`, `useSimEvents(filter, limit)`, `useSimFeed()` and `useSend()`. Components use only these. They never touch the worker or the client. `src/ui` imports sim code as types only (lint enforces it), which is why the debug clock formats the game time itself.

## Files

| File | Purpose |
|---|---|
| [mount.tsx](../../src/ui/mount.tsx), [app.tsx](../../src/ui/app.tsx), [debug-clock.tsx](../../src/ui/debug-clock.tsx), [index.ts](../../src/ui/index.ts) | Mount, the root component, the development clock, what the overlay exports |
| [styles/tokens.css](../../src/ui/styles/tokens.css), [fonts.css](../../src/ui/styles/fonts.css), [frames.css](../../src/ui/styles/frames.css), [components.css](../../src/ui/styles/components.css) | Tokens, fonts, frame classes, component styles |
| [styles/scale.ts](../../src/ui/styles/scale.ts), [frame-art.ts](../../src/ui/styles/frame-art.ts) | `--ui-scale`, the art switch |
| [state.ts](../../src/ui/state.ts), [sim-feed.ts](../../src/ui/sim-feed.ts), [sim-context.tsx](../../src/ui/sim-context.tsx) | State, the sim feed, the hooks |
| [icons.ts](../../src/ui/icons.ts), [icon-names.ts](../../src/ui/icon-names.ts) | Icon urls and names (the second is written by the art script) |
| [tools/ui-art/](../../tools/ui-art/build.ts) | The frame and icon generator, and the frame-style comparison page |
| `assets/fonts/`, `assets/art/ui/`, `assets/third-party/ui/` | Fonts, our frames and recoloured icons, the unmodified icon originals |

## What isn't built

The HUD and pause menu are built; dialogue, inventory, journal, inspector, save/load and settings content remain later phases; no sound on buttons (phase 29); no settings screen to change the text scale or reduced motion (phase 26), so those signals only change in code and the preview page.

The live HUD built on this foundation is in [the HUD guide](../20-hud/00-overview.md).
