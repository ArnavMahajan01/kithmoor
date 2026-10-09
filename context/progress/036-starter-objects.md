# 036 — Starter Objects

- **Spec:** [036-starter-objects.md](../feature-specs/02-world-model/036-starter-objects.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/content/objects.ts`: 15 objects with an exported id constant each, and `starterPlacements` giving each one a starting placement.
- The spec's objects: `obj:relic` (`value: 100`, inside the reliquary), `obj:reliquary` (container, `locked`, `open: false`, `heavy`, capacity 2, at the chapel), `obj:chapel-key` (held by Mara), `obj:fishing-rod` (Tom's cottage), `obj:rope` (`tieable`, `length_m: 3`, at the farm), `obj:bucket` (well), `obj:lantern` (`flammable`, tavern), `obj:bread` (`edible`), `obj:ale-mug` (tavern), `obj:shovel` (farm), `obj:ring` (river).
- Added to reach about 15: `obj:basket` (open container in the tavern, holds the bread), `obj:knife` (`sharp`), `obj:candle` and `obj:prayer-book` (chapel).
- `src/content/npcs/ids.ts` holds the villager id constants (`MARA`, `TOM`, `ELDA`) so objects and villagers refer to the same ids.
- `validatePlacements` (034/035) gained an optional `targets` argument that also checks `at` and `heldBy` point at real locations and villagers. `missingPlacements(objects, placements)` lists objects with no placement.
- `isClosed(object)` in `objects.ts`: a container is closed when `open` is false or it is `locked`; one with no `open` property (a basket) is always open. Perception (047) uses it.

## Verified

- `starter-objects.test.ts`: all 15 objects pass `ObjectSchema`; every object has exactly one placement and every placement has an object.
- `validatePlacements` with real targets (the starter locations and villagers) finds no problems: every placement points at something that exists.
- The relic starts inside the reliquary at the chapel (closed and locked), and the key is held by Mara.
- `npm run check` passes.

## Notes

- The ring is `hidden: true` in the river, which fits the Game Plan's "look for the ring the child dropped". Nothing can reveal it until the referee (property changes) exists, so villagers can't find it yet.
- Placement of the relic stays in the chapel; the mystery seed changes it later (per the spec's scope limits).
