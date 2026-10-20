# 250 — Indoor Visibility

- Spec: [250-npc-indoor-hide.md](../feature-specs/17-npc-rendering/250-npc-indoor-hide.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/17-npc-rendering`

## What was done

`readSpawnPoints` also reads each indoor place's `door:` point onto the navmesh (`doors`). At an `indoors` place a villager's spot is its door: they walk there and fade out over 0.6 s; leaving, they fade in at the door; hidden villagers show no bubble, icon or label, and their node is disabled.

2026-10-19 readability fix: a visible speaker reaching a door finishes their displayed speech before fading, so arrival no longer cuts a paginated line off after 0.6 s. Speech does not reveal someone already hidden indoors. Unit tests cover the hold and hidden-speaker case; the real-village renderer test covers all pages at a door and reappearance when the villager departs.

## Verified

- ✅ Sleeping villagers are not in the street: at the start (6:00, everyone at home) all three stood hidden on their cottage doors (`villagers.test.ts`, and the browser). In the browser Elda faded out at the chapel door and Tom faded in leaving it. Unit tests cover fading, holding while paused and starting hidden.
- ✅ `npm run check` passes (236 test files, 2,077 tests at the end of the phase); `npm run typecheck`, `npm run lint` and `npm run build` pass (the existing chunk-size warning remains).
