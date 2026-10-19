# Player character (229)

Source: `assets/third-party/kenney-mini-characters/Models/GLB format/character-male-a.glb` and its `Textures/colormap.png`. Kenney Mini Characters, CC0, already recorded in `assets/CREDITS.md` and the source pack's `SOURCE.md`. Originals remain unchanged.

`player.glb` is self-contained. Preparation used glTF Transform 4.5.1 NodeIO with ALL_EXTENSIONS, embedded the source texture, then ran `dedup` and `resample` (no geometry simplification). All 32 source animation clips remain available, but spec 229 does not play them.

The texture's RGB pixels were replaced by the nearest RGB colour in the Meadow wood, stone, grass, dirt, water and flower ramps, plus player gold `#ffbf3c`; alpha was preserved. The default scene's roots were parented beneath a new `player-metres` node scaled uniformly by 2.38335. The original measured height was about 0.67132 units; the prepared model is 1.6 metres tall with feet at Y=0. The wrapper keeps animated transforms and their names unchanged. Final size: approximately 177 KB.

The game imports this file through the manifest; Vite hashes it along with the other shipped assets. It requires no external texture or runtime asset URL.
