# Kithmoor art: batch C (nature) report

Date: 2026-10-18. Made by script in Blender 5.2.2 (the `bpy` module from PyPI); previews in Cycles.

## What was made

All 30 assets of batch C. Each is built alone in an empty scene, centred at the origin and standing on z = 0, by a
family script (one script per small family, as the brief allows); each asset folder also has its own
`build_<asset>.py`, which runs the family script for that asset only.

| Asset | Family script | Triangles | Budget |
|---|---|---|---|
| tree-oak-1 | `build_trees.py` | 13,092 | 15,000 |
| tree-oak-2 | `build_trees.py` | 12,152 | 15,000 |
| tree-birch | `build_trees.py` | 12,380 | 15,000 |
| tree-pine-1 | `build_trees.py` | 13,262 | 15,000 |
| tree-pine-2 | `build_trees.py` | 13,286 | 15,000 |
| tree-fruit | `build_trees.py` | 10,528 | 15,000 |
| tree-stump | `build_wood.py` | 982 | 4,000 |
| log-fallen | `build_wood.py` | 1,184 | 4,000 |
| bush-1 | `build_bushes.py` | 1,960 | 3,000 |
| bush-2 | `build_bushes.py` | 2,840 | 3,000 |
| bush-3 | `build_bushes.py` | 1,736 | 3,000 |
| rock-1 | `build_rocks.py` | 320 | 3,000 |
| rock-2 | `build_rocks.py` | 410 | 3,000 |
| rock-3 | `build_rocks.py` | 500 | 3,000 |
| rock-4 | `build_rocks.py` | 1,550 | 3,000 |
| rock-5 | `build_rocks.py` | 1,990 | 3,000 |
| grass-clump-1 | `build_grass.py` | 240 | 250 |
| grass-clump-2 | `build_grass.py` | 240 | 250 |
| grass-clump-3 | `build_grass.py` | 240 | 250 |
| grass-clump-4 | `build_grass.py` | 239 | 250 |
| flowers-1 | `build_flowers.py` | 304 | 600 |
| flowers-2 | `build_flowers.py` | 486 | 600 |
| flowers-3 | `build_flowers.py` | 446 | 600 |
| flowers-4 | `build_flowers.py` | 474 | 600 |
| flowers-5 | `build_flowers.py` | 456 | 600 |
| reeds | `build_plants.py` | 658 | 4,000 |
| cattails | `build_plants.py` | 454 | 4,000 |
| lily-pads | `build_plants.py` | 684 | 4,000 |
| ferns | `build_plants.py` | 1,354 | 4,000 |
| mushrooms | `build_plants.py` | 1,684 | 4,000 |

Budgets are from STYLE.md (tree 15k, bush and rock 3k, grass clump 250, flower patch 600). The stump, log, reeds,
cattails, lily pads, ferns and mushrooms are not in STYLE.md's table; they are held to the prop budget (4k).

Highlights against the brief:
- **Trees** have real branching structure: a flared, twisting trunk with root flares splits into main limbs that
  branch two or three more times and taper (`kit.broadleaf_tree()`); the crowns are many lumpy leaf clumps sitting on
  the branch ends, light on top, dark underneath, with soft normals pointing away from the crown's centre. Two oak
  shapes, a white-barked birch with lenticel marks and drooping twigs, an apple tree with fruit.
- **Pines** are layered tiers of drooping, toothed branch sprays (5-7 separate sprays per tier, not stacked cones),
  with a darker inner layer, a visible trunk and dead stubs at the foot.
- **Grass clumps**: 20-24 curved, tapering 3-segment blades, root dark to tip light, normals straight up, in short,
  tall, dry and seed-head variants, all under 250 triangles.
- **Rocks** are sliced into flat facets with rounded, auto-smoothed edges, mossy on top, grass at the foot.
- **Flowers**: one patch per palette flower, heads about 1.5 times real size.

## Not started

Nothing in batch C.

## How it is built

`kit.py` is batch A's kit (see batch A's report) plus a nature section:
- `broadleaf_tree()` / `grow_branch()`: recursive branching with taper, wobble, gravity and leaf clumps on the tips
  (none below 38% of the height); `leaf_clump()`; `bark_fn()` (mossy bark colour)
- `conifer_tier()`: one tier of drooping, toothed sprays with soft out-and-up normals
- `rock_shape()` / `rock()`: plane-sliced squashed spheres with `autosmooth()` normals and moss on up-facing areas
- `curved_blade()`, `add_two_sided()`, `stem()`, `petal_cup()`, `ring_disc()` (cut-wood rings), `run_family()`
- `Asset` can now be built several times from one script (`run_family`, `--only a,b`), and an asset can be a set
  of pieces (`Asset.piece()`; used by batches B and D).

Leaves are solid clumps (no alpha-tested cards) in every asset of this batch.

## How to rebuild

```
pip install bpy==5.2.2
python build_all.py                        # all 30 with previews (about 25 minutes on 4 CPU cores)
python build_all.py tree-oak-1 --no-render
python build_trees.py -- --only tree-birch
python tree-birch/build_tree-birch.py
python check_all.py
```

## Checks done

`check_all.py` loads every `.glb` back into a fresh Blender scene and checks names, budgets, windings, ground level
and previews. **All 30 pass.** Two things it reports on purpose rather than as problems:
- leaf and bush clumps have normals pointing away from the crown's centre (STYLE.md), so on the inner side of a clump
  the normal faces away from its triangle;
- grass, reed, cattail and fern blades, flower stems and the lavender spikes are built **two-sided** (each face has a
  reversed twin, both with straight-up normals). Reason: Babylon's glTF loader turns on two-sided lighting for
  double-sided materials, which flips the normal on back faces and would turn the far side of every blade black.
  This doubles their triangles, so clumps have 20-24 blades instead of 30-40.

Every asset was looked at in its previews and fixed: the first oaks were too tall with gappy, rock-like clumps; the
first pines read as pagodas; grass rendered black on the back of blades; rocks were round blobs with stretched
texture; the scale box hid small assets.

## Known problems

- **Research could not open pages** (only the search service resolved). See CREDITS.md.
- Tree crowns are clumps of solid geometry; an alpha leaf-card fringe would give a leafier edge from close up.
- The birch's bark marks are vertex colours on a 20-ring trunk: soft-edged from close up.
- Each asset carries a little grass at its foot in its `-grass` mesh; drop it if the map places its own.
- The `.glb` files embed their own copies of the generated textures (about 0.3-0.6 MB each).

## Time spent

About 1 hour 30 minutes of the session (research 10 minutes, kit and scripts with render-and-fix passes about
60 minutes, clean rebuild, checks and write-up about 20 minutes).
