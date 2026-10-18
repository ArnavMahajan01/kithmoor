# wheelbarrow

## What it is

A medieval-style wheelbarrow: one spoked wheel at the front (-Y), a flared plank tray, two long handles running from the axle to the grips at the back, two legs, a few turnips in it.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.425 to 0.425, y -1.003 to 1.226, z -0.033 to 0.73 (overall 0.85 x 2.23 x 0.76 m).
- Triangles: **1,544** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `wheelbarrow-flower` | 100 |
| `wheelbarrow-foliage` | 100 |
| `wheelbarrow-metal` | 216 |
| `wheelbarrow-wood` | 1,128 |

## Materials

- `flower`: flower heads, fruit, caps, small bright bits
- `foliage`: small leaves, lily pads, moss cushions
- `metal`: iron and bronze fittings, tools, bells
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- Tipped-over variant.

## Rebuild

`python wheelbarrow/build_wheelbarrow.py` (runs `build_vehicles.py` for this asset only), or `python build_vehicles.py -- --only wheelbarrow`; with a Blender binary: `blender --background --python wheelbarrow/build_wheelbarrow.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R3. Included: none.
