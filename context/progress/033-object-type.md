# 033 — World Object Type

- **Spec:** [033-object-type.md](../feature-specs/02-world-model/033-object-type.md)
- **Status:** ✅ Done
- **Date:** 2026-09-28

## What was done

- `src/sim/objects.ts`: `ObjectSchema` (Zod strict object: `id`, `name`, `description`, `tags`, `properties`) and `ObjectIdSchema`.
- `properties` is a partial record over the vocabulary's names, so unknown names are rejected.
- A refinement checks each value against its kind: flags need booleans, numbers need numbers. The message names the problem, e.g. `wet is a flag and needs a boolean, got 3`.
- `WorldObject` is derived from the schema (like `Location`). Its `properties` type is exactly the spec's `Partial<Record<PropertyName, boolean | number>>`.
- No location field; unknown keys like `location` are rejected (placement is 034).
- 035's optional `capacity` field, the `CONTAINER_TAG` constant, and `isContainer` are in this file too, so the object shape is defined in one place (see 035).

## Verified

- `objects.test.ts`: `wet: 3` is rejected with that message; `length_m: true` is rejected; unknown property names, a wrong id prefix, blank text, and a `location` key are rejected.
- The derived types match the spec (`expectTypeOf`).
- `npm run check` passes.
