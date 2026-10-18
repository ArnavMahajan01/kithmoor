# cart

## What it is

A two-wheeled hay cart (haywain): a plank bed, ladder sides flared out on staves, long shafts with a cross bar and a prop stick, an iron axle, two spoked wheels with iron tyres, a load of hay. The shafts point north (+Y).

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.97 to 0.97, y -1.3 to 3.138, z -0.015 to 1.781 (overall 1.94 x 4.44 x 1.8 m).
- Triangles: **3,040** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `cart-metal` | 420 |
| `cart-thatch` | 160 |
| `cart-wood` | 2,460 |

## Materials

- `metal`: iron and bronze fittings, tools, bells
- `thatch`: straw, hay, reed plumes
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A four-wheeled wagon variant; a harnessed horse later.

## Rebuild

`python cart/build_cart.py` (runs `build_vehicles.py` for this asset only), or `python build_vehicles.py -- --only cart`; with a Blender binary: `blender --background --python cart/build_cart.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R2. Included: none.
