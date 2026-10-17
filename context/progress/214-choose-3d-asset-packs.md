# 214 — Choose the Starter 3D Packs

- **Spec:** [214-choose-3d-asset-packs.md](../feature-specs/14-babylon-bootstrap/214-choose-3d-asset-packs.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- Chose one style (Kenney's, as `art-sources-3d.md` suggests: one main style, recoloured), all CC0, all with glTF/GLB downloads:
  - `assets/third-party/kenney-fantasy-town-kit/` — Fantasy Town Kit 2.0, 167 models: buildings and village pieces
  - `assets/third-party/kenney-nature-kit/` — Nature Kit, 329 models: trees, rocks, grass, flowers
  - `assets/third-party/kenney-survival-kit/` — Survival Kit, 80 models: props (the test crate)
  - `assets/third-party/kenney-mini-characters/` — Mini Characters, 12 rigged characters (plus accessories) with 32 animations
- Each pack unmodified with its `License.txt` and a `SOURCE.md` (download page, date, licence on the page that day, what was kept). Only the GLB/glTF models and textures were kept (11.5 MB); FBX, OBJ, DAE, STL and preview renders were left out and are listed in each `SOURCE.md`.
- `assets/CREDITS.md` lists the four packs.
- Not chosen: KayKit and Quaternius (other styles; KayKit's downloads are behind itch.io pages), Gobkit. They stay in `art-sources-3d.md` for later.

## Verified

- Licences: each pack's `License.txt` says "Creative Commons Zero, CC0", and each download page's licence row said "Creative Commons CC0" on 2026-10-18.
- Loading, scale and animations: a sample of each pack loaded with Babylon's glTF loader (`NullEngine`, materials skipped). Sizes in units: wall 1.00 tall, roof 0.65, fence 0.38, cart 0.89 × 0.54 × 1.34, watermill 1.80 tall, tree 1.71, rock 0.26, grass 0.25, flower 0.29, barrel 0.34, box 0.25, villager 0.78 tall (T-pose 1.10 wide). The kits share one scale, about 1 unit to 2.5 m, not 1 to 1.
- Animations (Mini Characters): static, idle, walk, sprint, jump, fall, crouch, sit, drive, die, pick-up, emote-yes, emote-no, holding-*, attack-*, interact-right/left, wheelchair-*. No talk or wave.
- One villager plays its walk animation in the Sandbox: `character-female-a.glb` (texture packed with `gltf-transform copy`) dropped into sandbox.babylonjs.com in a headless browser, `walk` chosen from its animation menu; two frames 330 ms apart show the legs and arms in different positions (`socials/14-babylon-bootstrap/images/villager-walk-sandbox.png`). The raw pack file fails in the Sandbox because its texture is a separate file.

## Recolour and scale plan (for 218)

- Uniform ×2.5 on every Kenney piece when the edited copies are made, so a wall is 2.5 m and a villager about 1.95 m (the characters are chibi: big heads).
- Every pack uses one small palette texture (`colormap.png`) or flat material colours (Nature Kit), so recolouring is a palette swap: map each Kenney swatch to the nearest Meadow colour (grass, dirt path, wood, stone, water, foliage, flowers in `ui-context.md`), then pack with glTF Transform into `assets/art/`.
- Talk and wave: `emote-yes` / `interact-right` stand in; a real wave needs a retargeted animation (Quaternius Universal Animation Library uses a different rig) or one made in Blender. Decide at 230.

## Notes

- The Sandbox check was automated (Playwright driving the real Sandbox page), not done by hand.
