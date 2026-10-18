# cottage-cass

**Who:** Old Cass, retired soldier and gossip

## What it is

A tall, narrow two-storey house, 4.0 m wide by 5.8 m deep, with its steep gable (56°) to the front. A rubble-stone ground floor with pale quoins; a timber-framed, plastered upper floor jettied 0.3 m over the front on joist ends, with a "man" frame on the front and braces on the sides; a dark-brown wooden-shingle roof; a carved finial at the front apex; a leaning brick chimney on the east side. Muted poppy-red shutters, flower boxes on the front, a lit gable window. Over the door: her old round shield, quartered in faded poppy and butter, with an iron rim and boss and a few nail heads, and two old spears crossed behind it. A teal door up a stone step, a lantern. Her bench with a back faces the square, with a lavender cushion, her walking stick and a pewter mug; her dented old helmet is a flower pot by the door. A rain barrel and a small woodpile on the west side, stepping stones to the square.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -6.281 to 6.139, y -6.845 to 6.04, z -0.3 to 9.335 (overall 12.42 × 12.88 × 9.64 m, including the yard, props and grass around it).
- Triangles: **65,767** as exported.

| Mesh                   | Triangles |
| ---------------------- | --------- |
| `cottage-cass-cloth`   | 44        |
| `cottage-cass-flower`  | 1,440     |
| `cottage-cass-foliage` | 1,460     |
| `cottage-cass-glass`   | 220       |
| `cottage-cass-glow`    | 176       |
| `cottage-cass-grass`   | 2,463     |
| `cottage-cass-lamp`    | 44        |
| `cottage-cass-metal`   | 1,616     |
| `cottage-cass-paint`   | 3,760     |
| `cottage-cass-plaster` | 192       |
| `cottage-cass-roof`    | 23,476    |
| `cottage-cass-stone`   | 21,480    |
| `cottage-cass-water`   | 52        |
| `cottage-cass-wood`    | 9,344     |

## Materials

- `cloth`: cloth, rope, nets, cushions, animals
- `flower`: flower heads, fruit, small bright bits
- `foliage`: small plants, herbs, flower-box leaves, fish
- `glass`: window glass, jars
- `glow`: lit windows, coals and hot iron (emissive)
- `grass`: grass blades, reeds, ferns (double-sided, normals up)
- `lamp`: lantern glass and candle flames (emissive)
- `metal`: iron fittings, tools, pots
- `paint`: painted wood: shutters, doors, painted boards, fences
- `plaster`: plaster and whitewash, figure, candles, mushroom stems
- `roof`: roof tiles, slates or shingles, ridge tiles, chimney pots
- `stone`: stone walls, chimneys, steps, slabs, pots
- `water`: water in barrels, troughs and the cauldron (alpha blend)
- `wood`: timbers, planks, frames, doors (stained), props

All shared names from STYLE.md; no new materials. Colours are per-piece vertex colours (`Col`) multiplied by our generated tileable textures.

## Markers

- Empties: `door`.

## Leaves

Solid clumps; no alpha cards.

## Notes

- Modelled with the ridge along X and the front gable at +X, then turned -90° about Z
  (kit `Asset.rotate_z()`), so the front faces south (-Y) as STYLE.md asks.

## Ideas to improve it

- A window opening onto the square with her leaning on the sill would suit the gossip.
- A notice nailed by the door.

## Rebuild

`python cottage-cass/build_cottage-cass.py` (bpy module) or `blender --background --python cottage-cass/build_cottage-cass.py` (from the batch folder). Add `-- --no-render` to skip the previews.

## Credits

References: R7, R8, R9. Included: none.
