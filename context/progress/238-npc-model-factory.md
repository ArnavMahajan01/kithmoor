# 238 — Villager Model Factory

- Spec: [238-npc-model-factory.md](../feature-specs/17-npc-rendering/238-npc-model-factory.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/17-npc-rendering`

## What was done

`NpcLookSchema` (`modelKey`, optional lowercase `#rrggbb` `tint`) is an optional `look` on `NpcProfileSchema`; rendering only reads it. Mara, Tom and Elda have `look.modelKey` `villager-mara`, `villager-tom`, `villager-elda`, three new manifest model entries. The models were prepared from CC0 Kenney Mini Characters already credited (`character-female-d`, `character-male-b`, `character-female-c`) exactly like the player: Meadow-palette texture embedded, a scale parent for 1.6 m with feet at 0, `dedup` and `resample`, all 32 clips kept, about 180 KB each. `assets/art/characters/NOTES.md` records the sources, heights and scales.

`createNpcActor` (`src/game/actors/npc-actor.ts`) copies the model with `instantiateModel` (shared geometry, own skeleton and animation groups), puts it under a node named after the villager, tints the villager's own material copies if asked, registers shadow casters, and has `setOpacity` for 250. `createVillagers` (`src/game/actors/villagers.ts`) makes one actor per villager on the first snapshot, at the spot of their sim location, turned to the spot's facing. `src/game/actors/facing.ts` holds the yaw helpers. The world state creates it as `WorldServices.villagers`.

## Verified

- ✅ 3 villagers appear in the right places: `villagers.test.ts` loads the real layout village, the three models and the real sim worker; each villager stands on the door point of their home (all three start at home at 6:00), 1.6 m tall, idle; leaving the world removes every mesh and animation group. In the browser, the first snapshot put each on their cottage's door point, and once the model sent them out they appeared on the square, the chapel doorstep and the farm.
- ✅ The manifest lists a model for every villager's look (`load-assets.test.ts`); the profile schema accepts a look and refuses a bad tint or key (`npc-profile.test.ts`).
- ✅ `npm run check` passes (236 test files, 2,077 tests at the end of the phase); `npm run typecheck`, `npm run lint` and `npm run build` pass (the existing chunk-size warning remains).

## Notes

The tint code path is in place but not exercised by a test; no villager uses a tint yet (each has their own model).
