# assets/art/maps

Recoloured copies of the Kenney palette textures used by the village scene (spec 218). Written by `npm run map:build`
(`tools/maps/build_village.py`); the same images are packed into `assets/maps/village.blend` and embedded (as WebP) in
`assets/maps/village.glb`. Edit the script, not these files: the next build overwrites them.

| File | Source | What changed |
|---|---|---|
| `meadow-town-colormap.png` | `assets/third-party/kenney-fantasy-town-kit/Models/GLB format/Textures/colormap.png` (Kenney Fantasy Town Kit 2.0, CC0) | Every pixel moved 80% of the way to its nearest Meadow palette colour (`context/ui-context.md`), keeping its own light and shade, so the swatches' gradients survive |
| `meadow-survival-colormap.png` | `assets/third-party/kenney-survival-kit/Models/GLB format/Textures/colormap.png` (Kenney Survival Kit, CC0) | The same |

The Nature Kit has no texture: its flat material colours are recoloured the same way inside the scene, each within its
family by material name (leaves to the foliage and grass greens, bark to wood, stone to stone, flowers to the flower
colours).

The match is automatic (nearest colour in CIE Lab, lightness weighted half). A hand pass in Blender may still be
wanted (spec 218 record).
