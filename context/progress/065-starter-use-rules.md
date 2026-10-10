# 065 — Starter Use Rules

- **Spec:** [065-starter-use-rules.md](../feature-specs/03-actions/065-starter-use-rules.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/content/use-rules.ts`: 13 rules: light and snuff a light source, fill a vessel at water, tie a rope around something tieable, dig farmland, dig the wilds, rake the shallows, cast a fishing line, unlock a container with a key, lock it again, open a container, close it, and eat food.
- Digging and raking reveal hidden objects lying at that place, so the child's ring in the river can be found with the shovel. (The farm and forest edge have nothing hidden yet; the rules are ready for the mystery seed.)
- Eating the bread uses it up and lowers hunger by 40.
- Small content changes so the rules have something to match: the bucket starts dry (`wet: false`) and tieable, the rope gets a `rope` tag, and the shovel a `digging` tag. No new property was needed.
- The starter world, the test world, and the tools' starter world now include these rules.

## Verified

- `starter-use-rules.test.ts`: one scenario per rule, and a check that every rule has a scenario (the spec's "a test per rule").
- Every rule references tags that exist on a starter object or place (or a person's `self` / `person`) and properties from the vocabulary; ids are unique; every rule passes the schema.
- A story test: Mara unlocks and opens the reliquary with the key, and the relic becomes visible.
- `npm run check` passes.

## Notes

- Opening a container takes a separate use of the container itself, after unlocking with the key.
