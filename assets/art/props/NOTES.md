# assets/art/props

Edited copies of third-party props (the `asset-licensing` skill). Each entry: the source pack and file, and what changed.

| File | Source | What changed |
|---|---|---|
| `crate.glb` | `assets/third-party/kenney-survival-kit/Models/GLB format/box.glb` (Kenney Survival Kit, CC0) | Run through glTF Transform 4.5.1 (`gltf-transform copy`) so its texture (`Textures/colormap.png`) is embedded in the `.glb` instead of beside it. Nothing else changed: same geometry, same colours, same size (0.25 units). The game's test model (spec 212). |
