# barrel

## What it is

A coopered barrel 0.95 m high: sixteen separate bowed staves with slightly different colours, four iron hoops (chime and quarter hoops), a planked head inset below the chime, a dark inner drum so no light shows between staves.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.344 to 0.344, y -0.344 to 0.344, z 0.0 to 0.95 (overall 0.69 x 0.69 x 0.95 m).
- Triangles: **1,424** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `barrel-metal` | 512 |
| `barrel-wood` | 912 |

## Materials

- `metal`: iron and bronze fittings, tools, bells
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A bung hole and a tap.

## Rebuild

`python barrel/build_barrel.py` (runs `build_containers.py` for this asset only), or `python build_containers.py -- --only barrel`; with a Blender binary: `blender --background --python barrel/build_barrel.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R1. Included: none.
