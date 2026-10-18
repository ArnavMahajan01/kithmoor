# Kithmoor art: batch A (homes) report

Date: 2026-10-18. Made by script in Blender 5.2.2 (the `bpy` module from PyPI), with previews rendered in Cycles.

## What was made

All nine homes in batch A, in the listed order. Each one is a separate script that builds it alone in an empty
scene, centred at the origin, front to the south (-Y), standing on z = 0. Each was rendered from the game's angle
and close up, and looked at and fixed before moving on.

| Asset           | Who                 | Roof                          | Triangles | Budget |
| --------------- | ------------------- | ----------------------------- | --------- | ------ |
| cottage-mara    | Mara, chapel keeper | slate                         | 61,034    | 70,000 |
| cottage-tom     | Tom, fisherman      | weathered wooden shingles     | 50,947    | 70,000 |
| cottage-elda    | Elda, tavern owner  | clay tiles                    | 69,877    | 70,000 |
| house-farmhouse | Hollis, farmer      | thatch (+ shingle lean-to)    | 55,423    | 70,000 |
| house-smithy    | Bram, blacksmith    | stone slates (+ clay lean-to) | 51,672    | 70,000 |
| hut-herbalist   | Wren, herbalist     | turf                          | 25,487    | 70,000 |
| cottage-pip     | Pip's family        | brown clay tiles              | 40,371    | 70,000 |
| cottage-cass    | Old Cass            | dark wooden shingles          | 65,767    | 70,000 |
| market-stall    | Lune, peddler       | striped cloth awning          | 12,008    | 20,000 |

What makes each one different (every footprint, roof and palette differs):

- **cottage-mara**: low coursed-stone cottage with bonded pale quoins; blue-grey slate in diminishing courses;
  whitewashed frames; a saint's niche with a lit candle and a carved sun-cross by the door; herb pots; picket fence
  and neat garden.
- **cottage-tom**: blue weatherboards peeling to grey; a sagging, mossy, weathered shingle roof; nets drying on
  poles; a fish rack with hanging fish; oars and a rod; an upside-down clinker rowing boat on logs; creels.
- **cottage-elda**: half-timbered on a stone plinth, jettied over two sides on a corner dragon beam; steep clay
  tiles with a dormer; flower boxes on every window; a bench with a ginger cat; a door with a cat flap; a rose.
- **house-farmhouse**: long, low, lumpy whitewashed cob; a deep rounded straw thatch in layered courses with rolled
  eaves and a pinned, point-cut block ridge; stable door; a hay-filled plank lean-to; cart wheels; hens.
- **house-smithy**: rubble-stone workshop under heavy stone slates; open-fronted forge under a tiled lean-to with a
  glowing hearth, hood and chimney, bellows, tool rack; anvil with a glowing bar, quench barrel, grindstone.
- **hut-herbalist**: tiny crooked board hut on a log sill, leaning and twisted; a turf roof with grass and flowers;
  round window; drying herb bunches; jars; cauldron on a tripod; wattle herb bed; mushrooms.
- **cottage-pip**: butter-yellow cottage with a round attic window; a tree with a rope swing; a toy cart with
  blocks; a ball; a rag doll on the step; a washing line of bright little clothes.
- **cottage-cass**: tall, narrow, gable to the square; stone below, jettied timber frame above; dark shingles;
  her shield and crossed spears over the door; a bench facing the square; a helmet flower pot.
- **market-stall**: plank counter under a crisp striped, scalloped awning; crates of produce, cloth, jars; hanging
  copper pots and lanterns; sacks; a two-wheeled hand cart.

## Not started

Nothing in batch A. Batches B–E were not started (one batch per session, as the brief says).

## How it is built

- `kit.py` is the shared module. It started as `reference/build_detail_test.py` (textures, `material()`,
  `Builder`, chamfered boxes, beams, cylinders, blobs, stone courses, windows, timber framing, roof tiles) and adds:
  - pieces: a top-chamfered `slab()` (18 triangles; used for every tile, slate, shingle and wall stone, whose backs
    are never seen), `beam(cheap=True)`, a swept `tube()` with elliptical sections, an extruded `prism()`,
    `ribbon()`
  - walls: `Wall` lines, `stone_wall()` with openings, lintels and bonded quoined corners, `plank_wall()`
    (weatherboards), `board_wall()` (vertical boards), and gable profiles
  - roofs: `Slope` (with ridge sag) and `roof_cover()` with clay, slate (diminishing courses) and shingle kinds,
    plus `roof_deck()`, `roof_trim()`, `ridge_caps()`, `thatch_roof()` and `turf_roof()`
  - openings: `window()` (recessed glass, glazing bars, shutters, chunky flower boxes with trailing leaves) and
    `door()` (planks, battens, strap hinges, ring, arched top, cat flap)
  - details: chimneys with soot, steps with worn edges, picket and rail fences, a spoked wheel, a clinker rowing
    boat, nets, a tree, a cat, herbs, flower pots, barrels, crates, lanterns, benches and more
  - weathering colour functions (`moss_fn`, `grime`, `soot_fn`)
  - `Asset`: one-material-per-mesh builders, a root empty, `door` / `stand-N` empties, `rotate_z()`, `deform()`
    (bends everything and keeps normals right) and `sub()` / `merge()` (build a part in its own frame), then saves the
    `.blend`, exports the `.glb` with the STYLE.md settings, writes `stats.json` and renders the two previews.
- Textures (`textures/`, 512 × 512, tileable PNG) are generated from numpy noise every build: wood, plaster, stone,
  roof, thatch, bark, ground, water, leaf, cloth, each an sRGB albedo and an OpenGL normal map. No outside files.
- Materials use only the shared names from STYLE.md. No new materials were added.

## How to rebuild

From this folder:

```
pip install bpy==5.2.2          # or use a Blender 4.2+ binary
python build_all.py             # all nine, with previews (about 10 minutes on 4 CPU cores)
python build_all.py cottage-tom --no-render
python cottage-mara/build_cottage-mara.py -- --samples 64
blender --background --python cottage-mara/build_cottage-mara.py       # with a Blender binary
python build_all.py --blender /path/to/blender
python check_all.py             # loads every .glb back and checks names, budget, windings, z, previews
```

Each script writes into its own folder: `<asset>.blend`, `<asset>.glb`, `preview-game.png`, `preview-close.png`
and `stats.json` (triangles per mesh, bounds). The builds are deterministic (fixed seeds).

## Checks done

`check_all.py` loads every `.glb` back into a fresh Blender scene. Its output for this batch:

```
cottage-mara      61034 tris  zmin -0.30  OK
cottage-tom       50947 tris  zmin -0.25  OK
cottage-elda      69877 tris  zmin -0.30  OK
house-farmhouse   55423 tris  zmin -0.26  OK
house-smithy      51672 tris  zmin -0.30  OK
hut-herbalist     25487 tris  zmin -0.18  OK
cottage-pip       40371 tris  zmin -0.26  OK
cottage-cass      65767 tris  zmin -0.30  OK
market-stall      12008 tris  zmin -0.04  OK
```

- Every `.glb` imports without errors; every object and material name is lowercase letters, digits and hyphens
  with no `.001` endings; every asset is within its triangle budget and has both previews.
- No triangle in any hard-surface mesh is wound against its normals (no holes when back faces are culled). The
  only mismatches are in the soft-shaded `-leaf` / `-foliage` clumps (Pip's tree crown 660, Mara 8, the herbalist
  19), where STYLE.md asks for normals pointing away from the crown's centre, so on the inner side of a clump the
  normal faces away from the triangle. That is by design.
- Nothing goes below z = -0.3 (only the stone footings reach it).

- The previews show a 1.6 m red box (a villager) for scale; doors are 2.0–2.1 m (Elda's and Cass's doors 2.05–2.1,
  the herbalist's 1.75 m with an arched top), sills about 0.9–1.0 m above the floor.
- The preview renders use Cycles on the CPU, 48 samples with denoising, 1280 × 720, one warm sun (#fff1c9, 48° high,
  from the south-east) and a light-blue world (#bfe3f5, 0.6). The green ground disc and the red box are added only
  for the previews and are not in the `.blend` or `.glb`.

## Known problems and things to know

- **Research could not open pages.** From the sandbox only the web-search service resolved; every direct fetch
  (YouTube, Wikipedia, all others) failed. All research is from search-engine summaries of the pages listed in
  CREDITS.md, and the three tutorials named in the brief could not be watched or read at all. See CREDITS.md.
- **Hidden geometry.** Walls are pieces on a solid core (no interiors); the main roof tiles continue under the
  Elda dormer; thatch rolls and tubes overlap each other; the smithy chimney passes through the lean-to roof. None of
  it shows, but it costs some triangles.
- **One-sided pieces.** Tiles, slates, shingles, wall stones and framing timbers are slabs chamfered on their
  visible face only; their undersides are flat. Fine from the game camera, plain from below.
- **Glass is opaque** dark blue (as in the reference); lit windows use the emissive `glow` material.
- **Grass, yards and gardens are part of each asset.** Each asset brings a ring of grass tufts (`-grass` mesh),
  and some a dirt yard or bed (`-ground` mesh) a centimetre or two above z = 0. Drop those meshes if the map makes
  its own ground; the flat patches may z-fight with terrain otherwise.
- **Elda's house is right at the 70,000 budget** (flower boxes and clay tiles); the others have room to spare.
- **The farmhouse's low thatch** hides most of its walls from the game camera. That is true to type, but the house
  reads mostly as roof.
- **The smithy's hearth** is under the lean-to and reads from above mainly by its glow and chimney; the anvil, the
  glowing bar and the quench barrel are in the open yard so the forge reads from the game camera.
- **Pip's tree** is a simple branching tree with solid leaf clumps (no alpha cards); batch C's trees are meant to be
  better, and it could be swapped (keep the swing branch).
- **Leaves and grass** are solid geometry with soft normals; no alpha-tested cards anywhere in this batch.
- The `glow` and `lamp` materials have fixed emission colours; their vertex colours change only the base colour.
- **File sizes.** Each `.glb` is 5–13 MB because it embeds its own copies of the generated 512 × 512 textures
  (each about 0.3–0.6 MB as PNG, since noise compresses poorly) and flat-shaded geometry with per-corner normals,
  uvs and colours. The textures are the same files in every asset (`textures/`), so the game can share them.
- Fish, hens and the cat use existing shared materials (`foliage`, `cloth`, `flower`) rather than new ones.

## Time spent

About 1 hour 15 minutes of wall-clock time in one session (01:30 to 02:45 UTC): about 10 minutes reading the
brief and the reference script and setting up Blender, 10 minutes of research, 45 minutes writing `kit.py` and the
nine scripts with render-and-fix passes on each, and 10 minutes for the final clean rebuild (`build_all.py`, about
9.5 minutes), the checks and this write-up.
