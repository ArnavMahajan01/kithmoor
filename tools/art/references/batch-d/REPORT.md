# Kithmoor art: batch D (props) report

Date: 2026-10-18. Made by script in Blender 5.2.2 (the `bpy` module from PyPI); previews in Cycles.

## What was made

All 25 props of batch D, built by seven family scripts; each asset folder has its own `build_<asset>.py` that runs
its family script for that asset only, plus the `.blend`, `.glb`, two previews, `stats.json` and `NOTES.md`.

| Asset | Family script | Pieces | Triangles | Budget |
|---|---|---|---|---|
| fence-wood | `build_fences.py` | straight, corner, gate, gate-leaf, broken | 1,640 | 4,000 |
| fence-picket | `build_fences.py` | straight, gate, gate-leaf | 964 | 4,000 |
| wall-stone-low | `build_fences.py` | straight, corner | 7,052 | 8,000 |
| barrel | `build_containers.py` | — | 1,424 | 4,000 |
| barrel-open | `build_containers.py` | water, apples | 3,072 | 4,000 |
| crate | `build_containers.py` | — | 1,268 | 4,000 |
| crate-stack | `build_containers.py` | — | 3,804 | 4,000 |
| sack | `build_containers.py` | — | 208 | 4,000 |
| sack-pile | `build_containers.py` | — | 848 | 4,000 |
| cart | `build_vehicles.py` | — | 3,040 | 4,000 |
| wheelbarrow | `build_vehicles.py` | — | 1,544 | 4,000 |
| bench | `build_furniture.py` | — | 208 | 4,000 |
| table | `build_furniture.py` | — | 732 | 4,000 |
| stool | `build_furniture.py` | — | 140 | 4,000 |
| lamp-post | `build_lights_signs.py` | — | 688 | 4,000 |
| lantern-hanging | `build_lights_signs.py` | — | 712 | 4,000 |
| signpost | `build_lights_signs.py` | — | 1,124 | 4,000 |
| notice-board | `build_lights_signs.py` | — | 2,268 | 4,000 |
| woodpile | `build_yard.py` | — | 1,352 | 4,000 |
| hay-bale | `build_yard.py` | square, round | 1,108 | 4,000 |
| washing-line | `build_yard.py` | — | 862 | 4,000 |
| ladder | `build_yard.py` | — | 248 | 4,000 |
| flower-pots | `build_yard.py` | — | 1,392 | 4,000 |
| bucket-well | `build_wells.py` | — | 1,326 | 4,000 |
| trough | `build_wells.py` | — | 444 | 4,000 |

Sets of pieces (fence-wood, fence-picket, wall-stone-low, barrel-open, hay-bale) keep each piece under an empty
named after it, with its own meshes and origin. **Gates can open**: each `gate-leaf` piece has its origin on the
hinge, so the game only has to rotate that empty.

Things to know about origins and facing:
- Straight fence and wall pieces run along X from -1 to +1 m and include a post (or end stones) at both ends.
- `cart`: shafts toward +Y. `wheelbarrow`: wheel toward -Y, handles toward +Y.
- `lantern-hanging`: the origin is on the wall at ground level; the wall plate is 2.2 m up and the lantern hangs
  out toward -Y.
- `ladder`: feet at the origin, leaning toward +Y (where a wall would be), top at about 2.9 m.

## Not started

Nothing in batch D.

## How it is built

`kit.py` is batch B's kit plus `stave_barrel()` (separate bowed staves, iron hoops, a planked head or an open top
with water or apples, a dark inner drum so no light shows between staves). Everything else reuses the kit (picket
fence, rail fence, wheels, lanterns, tables, benches, rope, cloth sheets, pots, rocks).

## How to rebuild

```
pip install bpy==5.2.2
python build_all.py                  # all 25 with previews (about 20 minutes on 4 CPU cores)
python build_all.py barrel cart --no-render
python cart/build_cart.py
python check_all.py
```

## Checks done

`check_all.py` loads every `.glb` back and checks names, budgets (4,000 per prop; wall-stone-low has two wall pieces,
so 8,000), triangle windings, depth below the ground (-0.3 m) and previews. **All 25 pass.**

Fixed on the way, from looking at the renders: barrel lids ignored the barrel's rotation; light showed through the
gaps between staves; sacks looked faceted (now soft-shaded); the wall lantern hung below the ground; tall props were
cropped in their close-ups.

## Known problems

- **Research could not open pages** (only the search service resolved). Most props follow general knowledge; see
  CREDITS.md.
- Where pieces join, fences have two posts side by side (each piece is complete on its own).
- The `.glb` files embed their own copies of the generated textures.

## Time spent

About 50 minutes of the session (research 5 minutes, scripts with render-and-fix passes 30 minutes, clean rebuild,
checks and write-up 15 minutes).
