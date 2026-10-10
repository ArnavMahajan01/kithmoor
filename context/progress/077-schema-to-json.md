# 077 — Zod to JSON Schema

- **Spec:** [077-schema-to-json.md](../feature-specs/04-brain/077-schema-to-json.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/brain/schema.ts`: `toJsonSchema(schema)` uses Zod's built-in `z.toJSONSchema` (draft-07, input side, shared parts inlined, cycles and unrepresentable types throw). It then strips `$schema`, `$id`, `$defs`, `definitions` and `examples`, and throws if a `$ref` is left. Results are cached per schema object.
- The features removed or refused, and why, are listed in a comment at the top of the file.

## Verified

- `schema.test.ts` (10 tests): a decision-shaped schema converts (limits, enum, `additionalProperties: false`), descriptions are kept, defaults make a field optional, repeated schemas are inlined with no `$ref`, a property named like a stripped keyword is not stripped, dates/bigints/sets/recursion throw, and the cache returns the same object.
- `npm run check` passes.

## Notes

- The real decision schema does not exist yet (it is spec 093), so the "decision schema converts" check was done with a decision-shaped test schema. Re-check it when 093 lands.
- `.transform`, `.refine` and `.pipe` do not throw (the model gets the input side); the `zod` and `structured-output` skills were corrected to say so.
