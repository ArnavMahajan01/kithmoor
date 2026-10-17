# 214 — Choose the Starter 3D Packs

Pick models so the village, villagers and props can start.

## Implementation

1. From `context/art-sources-3d.md`, pick free low-poly packs with a licence that allows commercial use (CC0 preferred), in a style that mixes well: buildings and village pieces, nature (trees, rocks, grass, flowers), props, and rigged villagers with idle, walk, talk and wave animations (or a retargetable animation library). Prefer glTF/GLB downloads; FBX is converted in Blender.

2. Put each pack unmodified in `assets/third-party/<pack>/` with its licence file and download page.

3. Open a sample of each in the [Babylon Sandbox](https://sandbox.babylonjs.com) to check it loads, its scale (1 unit = 1 metre), and its animations.

4. Record the choices and licences in `progress-tracker.md` Architecture Decisions, and note the recolour plan (to the Meadow palette in `ui-context.md`).

## Scope Limits

- no edits to the packs (recolouring and merging come with the village map, 218)

## Check When Done

- licence files are committed next to each pack
- one villager model plays its walk animation in the Sandbox
