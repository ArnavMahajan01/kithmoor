# lily-pads

## What it is

Eight floating lily pads (each a disc with the V-notch to its centre and a slightly curled lip) and two water lilies (three layers of pointed petals, white and pink, yellow centre) and a bud. The origin is at the water surface (z = 0).

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.776 to 0.896, y -0.707 to 0.916, z 0.012 to 0.134 (overall 1.67 x 1.62 x 0.12 m).
- Triangles: **684** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `lily-pads-flower` | 144 |
| `lily-pads-foliage` | 540 |

## Materials

- `flower`: flower heads, fruit, caps, small bright bits
- `foliage`: small leaves, lily pads, moss cushions

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A frog.

## Rebuild

`python lily-pads/build_lily-pads.py` (runs `build_plants.py` for this asset only), or `python build_plants.py -- --only lily-pads`; with a Blender binary: `blender --background --python lily-pads/build_lily-pads.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R10. Included: none.
