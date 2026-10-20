# Four medieval humans from the supplied references

Editable Blender sources and self-contained game exports, built on 2026-10-20.

| Reference | Blender source | Game export | Features |
| --- | --- | --- | --- |
| Realistic cloaked young man | `cloaked-traveler.blend` | `cloaked-traveler.glb` | Linen shirt, leather jerkin and belt, wool cloak/cowl, brown hair, leather boots |
| Illustrated woodcutter | `woodcutter.blend` | `woodcutter.glb` | Short-sleeved tan shirt, green trousers, beard, work boots |
| Illustrated long-tunic traveler | `tunic-traveler.blend` | `tunic-traveler.glb` | Long tunic, blue sash, green cap, beard, wrapped boots |
| Illustrated vest/shirt character | `vest-villager.blend` | `vest-villager.glb` | White shirt, long brown vest, dark trousers, lighter hair, narrower face |

Each `.blend` contains editable meshes grouped by material, a 53-bone deform armature, four original animation actions (`idle`, `walk`, `interact-right`, `sit`), packed textures, a studio camera and lights. Clothing is generated as fitted surfaces and cloth shells. These are first-pass game characters with natural human proportions, not scans or exact portraits of the supplied images. Facial likeness, hair grooming and cloth deformation can be refined manually in Blender.

Source images are unchanged under `reference/`, described in its README and reversible rename manifest. They are visual guidance only, not embedded textures. The anatomical mesh, morph and rig data are MakeHuman/MPFB CC0 assets, retained under `assets/third-party/makehuman-base/` with pinned revision, licence and download hashes. Kithmoor's script authors the clothing, hair, surface textures and animation. No MPFB addon code is installed or shipped.

The player's manifest uses the cloaked traveler and Tom uses the workwear model. Mara and Elda keep their existing models. The other two new designs are available as independent assets, without assigning male designs to the existing female villagers.

## Rebuild and review

- `npm run art:characters` — build all four in Blender, render two views each, optimize to meshopt/WebP GLB.
- `npm run art:characters -- --only woodcutter` — one model.
- `npm run art:characters -- --no-render` — skip previews.
- `npm run art:characters -- --optimize-only` — recompress existing intermediate exports.
- `npm run render` — review all four together in the village, with staged navmesh walking, poses and individual orbit views.
- `npm run characters` — orbit and inspect all four actual game models, with Idle/Walk/Talk and face/full-body views.

Builder: `tools/art/characters/build_reference_humans.py`. Wrapper: `tools/art/build-characters.ts`. Blender 5.2.2 LTS and glTF Transform 4.5.1 were used. Native Blender image packing makes sources portable; generated PNGs are also retained in `textures/`. Runtime GLBs embed their own compressed maps. Intermediate `.raw.glb` and Blender backups are gitignored.

## Studio previews

| Cloaked traveler | Woodcutter |
| --- | --- |
| ![Cloaked traveler](previews/cloaked-traveler-front.png) | ![Woodcutter](previews/woodcutter-front.png) |

| Long-tunic traveler | Vest villager |
| --- | --- |
| ![Long-tunic traveler](previews/tunic-traveler-front.png) | ![Vest villager](previews/vest-villager-front.png) |

These are studio renders. Use the Babylon.js review page to judge the actual compressed game materials and moving silhouettes.
