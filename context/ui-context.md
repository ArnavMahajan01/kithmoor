# UI Context

## Art Direction

Cozy top-down pixel art in the style of Stardew Valley. Warm, lived-in village; readable at a glance. Starting assets come from Kenney.nl and itch.io packs (kept unmodified in `assets/third-party/`). Custom art replaces them later without changing code.

- Tile size: `16×16` pixels.
- Character sprites: `16×16` or `16×32`, 4 facing directions, walk and idle animations.
- Default camera zoom: `3×` (integer zoom only).
- Phaser config: `pixelArt: true`, `roundPixels: true`. No smoothing anywhere.

## Theme

The UI overlay is dark ink panels over the bright game world, with warm parchment accents for the journal and dialogue. There is no light/dark mode switch; the palette is fixed.

All UI colors are CSS custom properties in `src/ui/styles/tokens.css`. Components must use these tokens — no hardcoded hex values in component styles.

| Role               | CSS Variable           | Value                      |
| ------------------ | ---------------------- | -------------------------- |
| Overlay backdrop   | `--bg-backdrop`        | `rgba(12, 10, 18, 0.6)`    |
| Panel              | `--bg-panel`           | `#1c1826`                  |
| Panel raised       | `--bg-panel-raised`    | `#262033`                  |
| Parchment          | `--bg-parchment`       | `#efe3c8`                  |
| Parchment shade    | `--bg-parchment-shade` | `#d9c9a3`                  |
| Panel border       | `--border-panel`       | `#3b3350`                  |
| Parchment border   | `--border-parchment`   | `#8a6f47`                  |
| Primary text       | `--text-primary`       | `#f4efe6`                  |
| Secondary text     | `--text-secondary`     | `#c9c0d6`                  |
| Muted text         | `--text-muted`         | `#8e85a0`                  |
| Ink text           | `--text-ink`           | `#2b2233`                  |
| Accent (player)    | `--accent-player`      | `#f2b84b` (lantern gold)   |
| Accent (mind / AI) | `--accent-mind`        | `#8b7cf6` (thought violet) |
| Accent (sim)       | `--accent-sim`         | `#3fb59a` (river teal)     |
| Clue verified      | `--state-verified`     | `#6cc36c`                  |
| Rumor              | `--state-rumor`        | `#e0a340`                  |
| Error / danger     | `--state-error`        | `#e5534b`                  |

The violet `--accent-mind` marks anything the model produced (thoughts, Mind Inspector, thinking bubbles). Teal `--accent-sim` marks game-code facts. This matches the decision-loop diagram in `Game Plan.md`.

## Typography

| Role                         | Font                 | CSS Variable     |
| ---------------------------- | -------------------- | ---------------- |
| Titles, labels, HUD numbers  | Pixelify Sans        | `--font-pixel`   |
| Dialogue, journal, inspector | Atkinson Hyperlegible | `--font-reading` |
| Debug / call logs            | JetBrains Mono       | `--font-mono`    |

Long text uses the reading font, never the pixel font. Fonts are self-hosted in `assets/fonts/`, not loaded from a CDN, so desktop builds work offline.

Base sizes: reading text `16px`, labels `14px`, HUD numbers `18px`. Users can scale UI text in settings (90%–140%).

## Borders and Radius

Pixel UI uses square or barely rounded corners.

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

No third-party component kit. Small Preact components in `src/ui/components/` (Panel, Button, Modal, Tabs, Tooltip, Toast, TextInput, Chip, Slot). Build new UI from these primitives.

## Icons

Pixel icons from the chosen asset pack, rendered at integer scale. Sizes: `16px` inline, `24px` action bar, `32px` inventory slots.

## Accessibility

- All overlay controls are reachable by keyboard.
- Text scale setting, reduced-motion setting (disables bubble pulse and screen tints animating), and colorblind-safe clue/rumor states (icon + color, never color alone).
