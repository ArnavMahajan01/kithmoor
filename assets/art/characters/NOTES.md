# Current reference-based humans (2026-10-20)

The manifest now uses `reference-humans/cloaked-traveler.glb` for `player` and `reference-humans/woodcutter.glb` for `villager-tom`. Four editable Blender sources, their compressed exports, texture sources, previews, build commands and limitations are documented in [reference-humans/README.md](reference-humans/README.md). Mara and Elda retain the prepared Kenney files below. The older `player.glb` and `villager-tom.glb` are retained historical assets, not the current manifest URLs. The new export tests load all four current human assets.

The following sections record the original preparation.

# Player character (229)

Source: `assets/third-party/kenney-mini-characters/Models/GLB format/character-male-a.glb` and its `Textures/colormap.png`. Kenney Mini Characters, CC0, already recorded in `assets/CREDITS.md` and the source pack's `SOURCE.md`. Originals remain unchanged.

`player.glb` is self-contained. Preparation used glTF Transform 4.5.1 NodeIO with ALL_EXTENSIONS, embedded the source texture, then ran `dedup` and `resample` (no geometry simplification). All 32 source animation clips remain available, but spec 229 does not play them.

The texture's RGB pixels were replaced by the nearest RGB colour in the Meadow wood, stone, grass, dirt, water and flower ramps, plus player gold `#ffbf3c`; alpha was preserved. The default scene's roots were parented beneath a new `player-metres` node scaled uniformly by 2.38335. The original measured height was about 0.67132 units; the prepared model is 1.6 metres tall with feet at Y=0. The wrapper keeps animated transforms and their names unchanged. Final size: approximately 177 KB.

The original phase-16 manifest imported this file; Vite hashes it along with the other shipped assets. It requires no external texture or runtime asset URL.

# Villagers (238)

| File | Villager | Source (`assets/third-party/kenney-mini-characters/Models/GLB format/`) | Measured height (units) | Scale |
|---|---|---|---|---|
| `villager-mara.glb` | Mara | `character-female-d.glb` | 0.77553 | 2.06311 |
| `villager-tom.glb` | Tom | `character-male-b.glb` | 0.66132 | 2.41939 |
| `villager-elda.glb` | Elda | `character-female-c.glb` | 0.77553 | 2.06311 |

Kenney Mini Characters, CC0, already recorded in `assets/CREDITS.md` and the pack's `SOURCE.md`. Originals remain unchanged. Each was prepared exactly like `player.glb`, with glTF Transform 4.5.1 (`NodeIO` with `ALL_EXTENSIONS`) and pngjs 7: the pack's `Textures/colormap.png` was embedded with every RGB pixel replaced by the nearest colour in the Meadow dirt, wood, stone, grass, water and flower ramps (alpha kept; no player gold), the scene's roots were parented under a new `villager-<name>-metres` node scaled uniformly so the model is 1.6 metres tall with feet at Y=0, then `dedup` and `resample` (no geometry simplification). All 32 source animation clips remain (`idle`, `walk`, `sit`, `interact-right` and the rest). Each file is about 180 KB and self-contained. The game loads them through the manifest by the `look.modelKey` on each villager's profile (`src/content/npcs/`).

## Pip (367)

`villager-pip.glb` derives from the preserved Kenney-based `villager-elda.glb` described above (character-female-c, CC0). `tools/art/child-variant.py` adds a uniform0.78 parent, giving1.248m stature without changing geometry, embedded texture, skin or32 clips. Warm tint belongs to the profile and is applied to each instance. No source assets replaced.
