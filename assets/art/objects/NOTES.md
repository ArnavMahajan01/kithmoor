# Full-cast trade props

Spec 366 adds fifteen original low-poly Meadow models, with no third-party geometry, textures or generated images. Source: `tools/art/build-full-cast-objects.py`, importing the primitives/palette in `tools/art/build-objects.py`. Run from the repository root with Blender `--background --python tools/art/build-full-cast-objects.py`; then optimize the new files using `optimiseGlb` from `tools/art/optimise.ts` (prune keeping leaves; meshopt; no flatten, join or simplify). Keep the original starter GLBs unchanged. All new models retain their named body mesh. Hammer/tool shapes are enlarged for the village camera; anvil/cart use physical scale.

## Inn bed (spec383)

`item-inn-bed.glb` is original procedural wood, mattress, pillow and blanket geometry from `tools/art/build-inn-bed.py`, using the existing Meadow palette. No third-party geometry or generated image is included. Optimized with `optimiseGlb`; the named body mesh remains. Prior object GLBs are unchanged.
