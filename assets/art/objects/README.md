# Starter object models

Fifteen original low-poly models in the Meadow palette, made for Kithmoor by `tools/art/build-objects.py` (remade 2026-10-21). No third-party geometry or textures. Units are metres, Y-up after glTF export. Rebuild from the repository root:

```sh
blender --background --python tools/art/build-objects.py
npm run icons -- --overwrite
```

Each model is bevelled and smooth-shaded where it should be, with several palette colours (wood staves, iron bands, gold trim, crusts, a red stone) converted from sRGB so they export exactly. Every model has a `body` mesh and a `breakable` mesh (hidden when broken: the lock, a glass pane, the handle, the stone, the candle's top). The reliquary, basket and prayer book have a `lid` whose origin is its hinge on the back edge, so `open` swings it up and back. There is no baked glow: lit lanterns and candles get their emissive look from the game. Things are drawn larger than life (`DISPLAY_SCALE` in the script, 1.15 to 1.8 times) so they read beside a 1.6 m villager from the game camera; in a hand the game shows them at 0.65 of that.
