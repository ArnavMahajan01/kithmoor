# UI Context

## Art Direction

Cozy top-down pixel art in the style of Stardew Valley. Warm, lived-in village; readable at a glance. Starting assets come from Kenney.nl and itch.io packs (kept unmodified in `assets/third-party/`). Custom art replaces them later without changing code.

- Tile size: `16×16` pixels.
- Character sprites: `16×16` or `16×32`, 4 facing directions, walk and idle animations.
- Default camera zoom: `3×` (integer zoom only).
- Phaser config: `pixelArt: true`, `roundPixels: true`. No smoothing anywhere.

## Theme

Vibrant and sunlit, like a summer meadow (look references: `context/references/look/`). The world is bright and saturated; the UI overlay is deep night-blue enamel panels with lantern-gold trim and gems, and warm butter-parchment for the journal and dialogue. Colours are saturated in the mid-tones, highlights lean warm, shadows lean cool blue, and nothing is plain grey or pure black. There is no light/dark mode switch; the palette is fixed.

All UI colors are CSS custom properties in `src/ui/styles/tokens.css`. Components must use these tokens — no hardcoded hex values in component styles.

| Role               | CSS Variable           | Value                       |
| ------------------ | ---------------------- | --------------------------- |
| Overlay backdrop   | `--bg-backdrop`        | `rgba(10, 18, 32, 0.55)`    |
| Panel              | `--bg-panel`           | `#17233d` (night enamel)    |
| Panel raised       | `--bg-panel-raised`    | `#22325a`                   |
| Parchment          | `--bg-parchment`       | `#fbecc6` (butter paper)    |
| Parchment shade    | `--bg-parchment-shade` | `#f0d59a`                   |
| Panel border       | `--border-panel`       | `#3a5a8c` (blue steel)      |
| Parchment border   | `--border-parchment`   | `#b4692f` (warm leather)    |
| Gold trim          | `--trim-gold`          | `#f2b840`                   |
| Gold trim light    | `--trim-gold-light`    | `#ffe08a`                   |
| Gold trim dark     | `--trim-gold-dark`     | `#a8621f`                   |
| Glint              | `--glint`              | `#fffbe8`                   |
| Primary text       | `--text-primary`       | `#fff8ec`                   |
| Secondary text     | `--text-secondary`     | `#c6d6f2`                   |
| Muted text         | `--text-muted`         | `#8ea3c4`                   |
| Ink text           | `--text-ink`           | `#3a2418` (warm brown ink)  |
| Accent (player)    | `--accent-player`      | `#ffbf3c` (lantern gold)    |
| Accent (mind / AI) | `--accent-mind`        | `#a07bff` (amethyst violet) |
| Accent (sim)       | `--accent-sim`         | `#2ec4a0` (river teal)      |
| Clue verified      | `--state-verified`     | `#6fd34f` (meadow green)    |
| Rumor              | `--state-rumor`        | `#ffa23a`                   |
| Error / danger     | `--state-error`        | `#ff5a4e` (poppy red)       |

The violet `--accent-mind` marks anything the model produced (thoughts, Mind Inspector, thinking bubbles). Teal `--accent-sim` marks game-code facts. This matches the decision-loop diagram in `Game Plan.md`. The gold trim and glint are drawn into the frame art (Visual Style below); the tokens let CSS effects (focus rings, the shine sweep) match it.

### World palette ("Meadow")

The tiles, sprites and props use one palette built from these ramps (each listed dark → light; dark ends lean blue, light ends lean yellow). Art from packs is recoloured to it.

| Ramp | Colours |
| --- | --- |
| Grass | `#24503a` `#2e6b3a` `#4e9a3c` `#7fc24a` `#c4e36a` |
| Dirt path | `#7a4e3a` `#9c6a45` `#d39a62` `#ecc489` |
| Wood | `#3e2a2a` `#5a3a26` `#8a5a34` `#b98552` |
| Stone | `#3b4a63` `#5d6f86` `#93a3b5` `#d2dbe2` |
| Water | `#1f5a73` `#2f8f9a` `#49b8b5` `#dff6ee` |
| Foliage dark | `#1c3a35` `#2a5a3a` `#3f7f3a` |
| Flowers | poppy `#ef4a3c`, cornflower `#4f83f0`, daisy `#fbf6ea`, buttercup `#ffd53d`, lavender `#b38cf0` |
| Light | sun `#fff1c9`, sky fill `#bfe3f5` |
| Shadow tint | `#2b4566` at about 35% (never grey or black) |

Rules taken from the references: dense grass with colour variation (lighter and yellower patches, darker at the roots), flowers scattered as small specks and grouped in patches rather than spread evenly, props grouped around rocks, fences and trees, and soft warm sunlight with cool blue shadows. Outlines use the darkest step of the object's own ramp, not black.

## Typography

| Role                         | Font                 | CSS Variable     |
| ---------------------------- | -------------------- | ---------------- |
| Titles, labels, HUD numbers  | Pixelify Sans        | `--font-pixel`   |
| Dialogue, journal, inspector | Atkinson Hyperlegible | `--font-reading` |
| Debug / call logs            | JetBrains Mono       | `--font-mono`    |

Long text uses the reading font, never the pixel font. Fonts are self-hosted in `assets/fonts/`, not loaded from a CDN, so desktop builds work offline.

Base sizes: reading text `16px`, labels `14px`, HUD numbers `18px`. Users can scale UI text in settings (90%–140%).

## Visual Style

The overlay must look like a finished game, not a styled web page. Flat rectangles with a border and a radius are the **fallback** only (see Borders and Radius below); the real look comes from art:

- **Sliced pixel frames.** Panels, buttons, slots, tabs, chips, and the dialogue box are drawn frame images from the chosen UI pack, stretched without distortion by 9-slice (`border-image-slice` with `image-rendering: pixelated`, edges `round` or `repeat`, never `stretch`). The pack, its licence, and the slice sizes of each frame are recorded in `assets/third-party/ui/README.md`.
- **Two material families, matching the two panel variants:** `ink` (night-blue enamel with lantern-gold trim and a gem, over `--bg-panel`) for HUD, inspector, menus, and `parchment` (butter-yellow paper with a leather edge) for dialogue and journal. Trim colours stay on the palette above; the pack is recoloured (palette-swapped) to match rather than the palette bending to the pack.
- **Real icons, not labels.** Action bar, inventory, clue/rumour marks, mood, and weather are pixel icons from one set (sizes under Icons). Text-only buttons are for settings and menus.
- **Depth and texture.** Inner shadow on panels, a bevel and a 1px press offset on buttons, paper grain on parchment, a soft drop shadow under floating panels. No gradients or glows that a pixel artist would not draw.
- **Motion, small and purposeful** (all off under reduced motion): panels slide and fade in over about 150 ms in steps (not eased smoothly), buttons press down, new clues and toasts pop in with a 2-frame overshoot, the thinking dots pulse. Click and open/close sounds come from phase 29.
- **Integer scale only.** UI pixel art is drawn at 1× and shown at `--ui-scale` (2 or 3, a whole number chosen from the window size), so frames and text stay crisp. The text-scale setting changes font size, not frame scale.
- **No stock look.** No default browser controls, no system-looking buttons or scrollbars, no rounded "card" panels, no purple-gradient anything. Every control is skinned.

### Art pipeline

Starting art comes from licensed packs kept unmodified in `assets/third-party/`; our recoloured or edited copies go in `assets/art/ui/` with a note of what changed. Custom art can replace any of it without code changes, because components only reference frame and icon names. Item and prop icons can also be made in Blender (by hand or with an MCP) by modelling the object, rendering it small and without anti-aliasing under a fixed light, and reducing it to the palette, which keeps lighting consistent across a set. Blender is not used for panels, buttons, or frames; those are 2D pixel art.

## Borders and Radius

Used for the fallback style (before the art pack is in, in tests, and in the debug panels) and for the shape rules the frames follow. Pixel UI uses square or barely rounded corners.

| Context               | Style                                 |
| --------------------- | ------------------------------------- |
| Buttons, chips, slots | `2px` border, `4px` radius            |
| Panels                | `2px` border, `6px` radius            |
| Modals                | `3px` border, `8px` radius, backdrop  |

## Game View

- Main view: top-down map, camera follows the player with a small deadzone.
- Y-sorted depth: sprites lower on screen draw on top.
- Day/night: a full-screen tint layer driven by the sim clock (dawn warm, noon neutral, dusk orange, night blue).
- NPC name labels appear on hover or when within talk range.

### Bubbles

| Bubble   | Look                                          | When                                   |
| -------- | --------------------------------------------- | -------------------------------------- |
| Thinking | Small violet `…` with a slow pulse            | While the NPC's model call is pending  |
| Speech   | White rounded box, ink text, tail to speaker  | When an NPC `say` event is in range    |
| Thought  | Violet cloud, italic, only in inspector mode  | When the Mind Inspector is on          |
| Activity | Small icon (fish, sleep, hammer)              | While a long action runs               |

Speech bubbles wrap at 28 characters per line, show at most 3 lines, and page through longer lines.

## Overlay Layout

- **HUD (top):** clock + day on the left, current location name in the center, notification toasts on the right.
- **Action bar (bottom center):** interact, talk, give, inventory, journal.
- **Mind Inspector (right side panel, toggleable):** selected NPC's thought, intent, goals, top memories, opinion of the player.
- **Dialogue (bottom, full width):** parchment box, NPC portrait/name on the left, history above, input below, quick replies as chips.
- **Journal (center modal):** parchment book with tabs: Clues, Rumors, People, Places, Notes, Accuse.
- **Menus (center modal):** title, pause, settings, save/load.

When any text input has focus, game keyboard input is suspended.

## Component Library

No third-party component kit. Small Preact components in `src/ui/components/` (Panel, Button, Modal, Tabs, Tooltip, Toast, TextInput, Chip, Slot), skinned with the sliced frames above. Build new UI from these primitives, and look at the result in the UI preview page (`ui-preview.html`) before building the next screen on it.

## Icons

Pixel icons from one chosen set (recorded in `assets/third-party/ui/README.md`), rendered at integer scale. Sizes: `16px` inline, `24px` action bar, `32px` inventory slots.

## Accessibility

- All overlay controls are reachable by keyboard.
- Text scale setting, reduced-motion setting (disables bubble pulse and screen tints animating), and colorblind-safe clue/rumor states (icon + color, never color alone).
