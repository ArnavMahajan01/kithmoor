# 249 — Name Labels

- Spec: [249-name-labels.md](../feature-specs/17-npc-rendering/249-name-labels.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/17-npc-rendering`

## What was done

Name labels under the feet show on hover (`pointerOver`, from the projected feet and head points, no 3D picking), within talk range (the 1.5 m interaction range), or for the interaction target. Villagers register as `npc` interaction targets.

## Verified

- ✅ Labels are readable at every zoom step: in the browser at 26, 40 and 60 m the labels were 14 px (23 px tall boxes) for the hovered villager (Elda) and the one in talk range (Mara); screenshots inspected.
- ✅ Hover unit tests.
- ✅ `npm run check` passes (236 test files, 2,077 tests at the end of the phase); `npm run typecheck`, `npm run lint` and `npm run build` pass (the existing chunk-size warning remains).

## Notes

Talk range isn't defined in the context files; the existing 1.5 m interaction range is used (E talks to a villager in that range). Added to Open Questions.
