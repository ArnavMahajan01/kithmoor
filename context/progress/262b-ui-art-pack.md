# 262b — UI Art and Icons

- Spec: [262b-ui-art-pack.md](../feature-specs/19-ui-foundation/262b-ui-art-pack.md)
- Status: ✅ Done
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

Three frame options were made the same size over a screenshot of the village (`npm run ui:options`): A "enamel and gem" (our own SVG), B "lantern rim" (our own SVG, a thick glossy tube, no gem) and C Kenney's UI Pack Adventure (CC0) recoloured. The author chose **A** and the **game-icons.net** icon set (47 icons, CC BY 3.0). `tools/ui-art` (`npm run ui:art`) draws the frames into `assets/art/ui/` (ink and parchment panels and modals, button and pressed button, slot, tabs, chips, five gems, a paper grain) and recolours the icons into a gold and an ink set. The unmodified icon originals are in `assets/third-party/ui/game-icons-net/` with their licence; both READMEs and `assets/CREDITS.md` name every source and licence.

## Verified

- ✅ The author chose the frame style (A) and the icon set (game-icons.net, recoloured).
- ✅ `assets/art/ui/README.md` and `assets/third-party/ui/README.md` exist and name every licence (own work, CC BY 3.0 with the five authors, CC0 for the comparison pack); a test checks they and the credits exist.
- ✅ `assets/art/ui/` has an ink and a parchment frame set (`panel-*`, `modal-*`, `tab-*`, `chip-*`) and the icon set; a test checks every icon name has both tones.
- ✅ `npm run typecheck`, `npm run lint` and `npm run build` pass.

## Notes

The Kenney pack was removed from `assets/third-party/` after it was not chosen; three recoloured pieces stay in `tools/ui-art/options/c-kenney/` as the record. The repository's `badges/` icon folder was not used because the licence file names no author for it. The happy and sad mood icons are a rainbow star and a tear-streaked face because game-icons.net has no plain smiley: revisit when the mood display is built (phase 20).
