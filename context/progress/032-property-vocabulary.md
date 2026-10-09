# 032 — Property Vocabulary

- **Spec:** [032-property-vocabulary.md](../feature-specs/02-world-model/032-property-vocabulary.md)
- **Status:** ✅ Done
- **Date:** 2026-09-28

## What was done

- `src/sim/properties.ts`: `PROPERTY_VOCABULARY`, 15 entries of `{ name, kind, meaning }`.
  - 12 flags: `wet`, `lit`, `broken`, `open`, `locked`, `hidden`, `edible`, `heavy`, `tieable`, `flammable`, `sharp`, `dirty`.
  - 3 numbers: `length_m`, `uses_left`, `value`.
- `PropertyName` is the union of the names, derived from the constant so the two can't drift apart.
- `isKnownProperty(name)` is a type guard and `propertyKind(name)` returns the kind; both are O(1) through a map built once.
- `PROPERTY_NAMES` is a tuple of the names, used by the object schema in 033.

## Verified

- `properties.test.ts`: `isKnownProperty("shiny")`, `"Wet"`, and `"toString"` are false, and `const x: PropertyName = "shiny"` is a compile error (`@ts-expect-error`, enforced by typecheck).
- Also covered: the exact flag and number lists, one-line meanings, no duplicates, and kinds.
- `npm run check` passes.

## Notes

- Only the properties the spec lists; add more only when an object or rule needs them.
