# 220m — Scatter Brush

Paint trees, rocks, flowers and grass instead of placing them one by one.

## Implementation

1. A scatter brush: pick one or more catalog models, then paint with a density, a size range, random rotation and a keep-away distance from buildings, paths and water. A matching erase brush.

2. Placement looks natural, not even: clusters from a noise mask plus minimum spacing, following ui-context's Meadow rules (flowers in patches, props grouped around rocks and trees).

3. Scatter layers are stored compactly (model key plus position, yaw and scale arrays), not as separate items. **Bake** turns part of a layer into normal items to fine-tune one tree; **Absorb** turns items back into the layer.

4. In the game, scatter layers draw as thin instances. The grass layer's density follows the graphics settings; 227 adds wind.

## Scope Limits

- no wind or animation (227)

## Check When Done

- painting 5,000 grass clumps keeps the editor responsive; the game's frame time with them is recorded per preset
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
