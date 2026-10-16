# 172 — Mystery Seed Schema

- **Spec:** [172-mystery-seed-schema.md](../feature-specs/11-mystery/172-mystery-seed-schema.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `src/sim/mystery/types.ts`: `MysterySeedSchema` with every field the spec lists (`id`, `title`, `premise`, `facts`, `secrets`, `initialKnowledge`, `placements`, `pinnedGoals`, `solution`, `timeline`), plus three optional ones later specs need: `properties` (object properties at the start, from the closed vocabulary; the relic's `hidden`), `personaNotes` (spec 175) and `nudges` (spec 180, "nudge types in data").
- Cross-checks inside the seed: unique fact ids and timeline ids; secrets, knowledge, solution, timeline lessons, nudges and `contradicts` may only name the seed's own facts; required facts must be true clue facts; the culprit is a villager id.
- `TimelineEventSchema` (`arrive` / `say` / `reveal`; `say` needs a speaker, `reveal` a change) and `NudgeSchema` (`reveal` / `approach` / `scene`).
- The world's side: `MysteryState` (`world.mystery`) and `Outcome` (`world.outcome`), both null in a new world.

## Verified

- `types.test.ts`: a whole seed parses; unknown facts in secrets, knowledge, solution and timeline fail; required facts must be true clues; duplicates and unknown fields fail; properties are checked against the vocabulary; the culprit must be a villager; timeline `say`/`reveal` rules.
- `npm run check` passes.

## Notes

- The extra optional fields are additions to the spec's list, each needed by a later spec in this phase.
