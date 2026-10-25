# UI art

The frames and icons the HTML overlay is drawn with (specs 262b and 262c). Code never names a file: `src/ui/styles/frames.css` names the frame classes, and `src/ui/icons.ts` finds an icon by name, so any of this can be replaced by new art with the same file names.

## Frames: our own SVG, style "enamel and gem"

Drawn by `tools/ui-art/` (`npm run ui:art` rewrites every file below; the palette is `PALETTE` in `tools/ui-art/svg.ts`, the colours of `context/ui-context.md`). Only the trim is drawn: the fill, inner shadow and radius are CSS. They are `border-image` sources: the corners keep their shape and the middle of each edge stretches, so one file serves any size. All are vector, so they stay sharp at any `--ui-scale`.

| File | Used by | Slice (units) | Drawn at (design px) | Notes |
|---|---|---|---|---|
| `panel-ink.svg` | `frame-ink` | 28 of 84 | 14 (border 7.5) | bevelled gold band, blue-steel line, four gold rivets, thin gold corner arcs |
| `panel-parchment.svg` | `frame-parchment` | 28 of 84 | 14 (border 8) | stitched leather edge, brass line, four brass studs |
| `modal-ink.svg`, `modal-parchment.svg` | `frame-modal`, `frame-modal-parchment` | 40 of 120 | 16 (border 8) | richer trim, corner gems |
| `button.svg`, `button-pressed.svg` | `frame-button`, `frame-button-pressed` | 16 of 48 | 8 (border 3) | thin gold rim; pressed flips the light |
| `slot.svg` | `frame-slot` | 16 of 48 | 8 (border 2.5) | recessed bevel with gold corner brackets |
| `tab-ink.svg`, `tab-parchment.svg` | `frame-tab` | 16 of 48 | 8 (border 3) | open at the bottom so the active tab joins its panel |
| `chip-ink.svg`, `chip-parchment.svg` | `frame-chip` | 16 of 48 | 8 (border 2) | thin rim |
| `gem-gold.svg`, `gem-mind.svg`, `gem-sim.svg`, `gem-verified.svg`, `gem-error.svg` | `frame-gem` | none | 21 × 24 | the gem set into the top edge, in the accent colours |
| `parchment-grain.svg` | `frame-parchment` fill | none | 160 tile | faint paper grain and fibres from SVG noise |

"Slice" is the corner size in the file's own units; it is drawn at the radius the frame follows (a 28-unit slice at the 14 px panel radius, so one unit is half a pixel).

The frame style was chosen from three options made the same size over a screenshot of the village (`npm run ui:options`): A "enamel and gem" (ours, this one), B "lantern rim" (ours, one thick glossy tube, no gem) and C Kenney's UI Pack Adventure recoloured (CC0). The author chose A on 2026-10-22. The options page and the comparison art are in `tools/ui-art/` (`npm run ui:options`).

## Icons: game-icons.net, recoloured

`icons/gold/<name>.svg` (lantern gold with a dark outline, for ink panels) and `icons/ink/<name>.svg` (dark brown with a light outline, for parchment). Made by `tools/ui-art/icons.ts` from the unmodified originals in `assets/third-party/ui/game-icons-net/`: the black background is dropped, the white shapes are filled with a palette gradient and drawn twice, once wider as the outline. 47 icons; the name list (`ICONS`) is the single source and generates `src/ui/icon-names.ts`. Item icons (inventory objects) are separate: `assets/art/icons/`, rendered from our own models by spec 256.

Licence: the icons are CC BY 3.0, credited in `assets/CREDITS.md`. They look like one set because they come from one site; sizes are 16 / 24 / 40 design px (`--icon-inline`, `--icon-bar`, `--icon-slot`).

## Changes made to third-party art

- game-icons.net: background shape removed, fill and outline recoloured, nothing redrawn. The shapes are the authors' own.
- Kenney UI Pack Adventure: fills swapped to the palette for the comparison page only (not shipped).

The report flag (`icons/gold/flag.svg`, `icons/ink/flag.svg`) is an original project-drawn vector in `tools/ui-art/icons.ts`, generated through the same palette pipeline. It does not add a third-party license.
