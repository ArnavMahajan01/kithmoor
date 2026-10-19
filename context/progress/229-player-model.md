# 229 — Player Model

- Spec: [229-player-model.md](../feature-specs/16-player-movement/229-player-model.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/16-player-movement`

## What was done

`createPlayerActor` in `src/game/actors/player-actor.ts` copies a model by manifest `modelKey`, places its feet on the navmesh at `spawn:player-start`, and honours marker facing relative to village north. The player is exposed as `WorldServices.player`, which supplies the camera target. Meshes receive shadows and join the existing sun's caster list. Leaving the world unregisters casters and disposes the actor copy and transform while retaining the source container for re-entry.

The existing CC0 Kenney Mini Characters `character-male-a.glb` was prepared as `assets/art/characters/player.glb`: embedded Meadow palette texture, 1.6 m height, a static scale parent preserving animated transforms, and glTF Transform 4.5.1 dedup/resample. Approximately 177 KB. Source assets remain unchanged; source, scale and palette are recorded in `assets/art/characters/NOTES.md`. The existing credits already cover this pack.

No animations play in this spec. No input, movement, simulation commands or interaction behavior were added. Navigation is required for visible player placement; an unusable spawn reports an error.

## Verified

- `npm run check`: type checking, lint and all 222 test files / 2,022 tests pass. The sandbox run could not open integration-test servers; the full successful run had local server access.
- `npm run build`: passes. Babylon startup chunk: 684.04 KB, 148.88 KB gzip; game entry: 253.46 KB, 76.67 KB gzip. Existing build warning about chunks over 500 KB remains.
- Real-file tests load the prepared player and village, check navigable spawn, height, feet position, shadow registration, stopped clips and complete removal/re-entry. A spawn with no walkable point fails without creating an actor.
- Brave/Chromium headless using Apple M4 Pro Metal: player at `[0, 0.20000001788139343, -6]`, two visible render meshes, zero playing animation groups, no runtime exceptions. Inspected overview and close-up screenshots (`/tmp/npc-player-world.png`, `/tmp/npc-player-close.png`). The character is visible in its unanimated pose.
- Updated phase guide, guide index/story, scene description, executable four-step walkthrough and quiz, file map, architecture/UI context and tracker.

## Next

230: map the source clips and blend idle/walk. Specs 230–236 remain unstarted. No commit or push performed.
