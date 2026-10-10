# 085 — Replay Brain

- **Spec:** [085-replay-brain.md](../feature-specs/04-brain/085-replay-brain.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/brain/adapters/replay.ts`: `createReplayBrain(entries)` answers each call from the logged entries in the order the calls started, matched by `purpose`. A different purpose than the next logged one, or running out of entries, is a `replay_mismatch` error that does not use up the log. A call that failed originally fails the same way, so the game takes the same fallback. A logged reply that no longer fits the schema is also a mismatch.
- `tools/brain/toy-mind.ts`: a deliberately tiny stand-in for the minds phase (each due villager asks the brain what to do and the answer becomes one action). Throwaway; it exists so replay could be tested against the real simulation.

## Verified

- `replay.test.ts` (9 tests) and `tools/brain/replay-world.test.ts` (5 tests). The spec's check: a mock brain runs the toy minds over the starter village for 12 rounds (35 calls, 6 walks, 14 sayings, 15 waits), its log is written, and replaying that log gives exactly the same world (compared with `toEqual`), both from memory and from a `calls.jsonl` file on disk. A different run does give a different world, and a failing brain leaves the clock running.
- `npm run check` passes.

## Notes

- Replay needs the same calls in the same order. With more than one call at a time (`maxConcurrent` > 1) the order can differ between runs, so replays should use the default of 1.
