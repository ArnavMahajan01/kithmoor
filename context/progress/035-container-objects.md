# 035 — Container Objects

- **Spec:** [035-container-objects.md](../feature-specs/02-world-model/035-container-objects.md)
- **Status:** ✅ Done
- **Date:** 2026-09-28

## What was done

- In `src/sim/objects.ts`:
  - `CONTAINER_TAG = "container"` and `isContainer(object)`.
  - An optional `capacity` (a positive whole number: the most objects directly inside; none means no limit). The schema rejects `capacity` on an object without the `container` tag.
- `contentsOf(world, containerId)` in `src/sim/placement.ts`:
  - Lists only what is **directly** inside, sorted by id.
  - Time O(P + K log K); it scans placements instead of keeping a second index, so contents are never stored twice.
- `validatePlacements(objects, placements)` returns every problem found:
  - an unknown placed object;
  - something placed inside an unknown object or a non-container;
  - an over-full container;
  - **placement cycles**, e.g. `placement cycle: obj:box is inside obj:cart is inside obj:box`.
- Cycle detection walks each `inside` chain once (O(N)) and reports each cycle a single time.

## Verified

- `placement.test.ts`: a box inside itself gives `placement cycle: obj:box is inside obj:box`, and a box inside its own contents gives the two-step cycle message, reported once.
- Also covered: non-container and unknown targets, over capacity, an unknown placed object, and consistent placements pass.
- `objects.test.ts` covers the `capacity` and tag rules.
- `npm run check` passes (105 tests); Prettier passes.

## Notes

- No open/closed behavior yet (per the spec's scope limits; it will use the `open` property).
- `validatePlacements` gained an optional third argument in 036 that also checks every `at` location and `heldBy` villager exists (the player always does). `missingPlacements` (also 036) lists objects with no placement.
