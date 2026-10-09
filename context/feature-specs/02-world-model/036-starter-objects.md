# 036 — Starter Objects

Phase 0 objects as data.

## Implementation

1. Create `src/content/objects.ts` with about 15 objects, including:
   - `obj:relic` (small, `value`, hidden in the chapel reliquary at start)
   - `obj:reliquary` (container, `locked`)
   - `obj:fishing-rod`, `obj:rope` (`tieable`, `length_m: 3`), `obj:bucket`, `obj:lantern` (`flammable`)
   - `obj:bread` (`edible`), `obj:ale-mug`, `obj:shovel`, `obj:ring` (child's lost ring), `obj:chapel-key` (carried by Mara)

2. Place each object with an initial placement.

3. Validate with a test.

## Scope Limits

- relic placement will be changed by the mystery seed later — keep the chapel placement here

## Check When Done

- all objects pass `ObjectSchema`
- every placement points to something that exists
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
