# 185 — Harness Entry Point

- **Spec:** [185-cli-entry.md](../feature-specs/12-sim-harness/185-cli-entry.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `tools/sim-cli/runner.ts`: `runSim(config, buildBrain, hooks)` builds the starter village (`tools/shared/starter-world.ts`) with the mystery applied (`startingWorld`), and loops until midnight at the end of the last day or until the mystery has an outcome. Each stop is the next 10-minute mark (`TICK_MINUTES`), a player command's minute, or an interactive pause: `tick`, the day summary if the day changed, the player's commands, `runMindStep`, `runConversationStep`, `runBackgroundWork`.
- A crash is caught and reported (status `crashed`, the stack); Ctrl-C stops at the next stop and still writes the report.
- `tools/sim-cli/brains.ts`: the brain for `mock`, `ollama` or `replay`, always queue → call log → adapter with one call at a time, so the call order (and so replays) never depends on timing. `ollama` and `replay` come from `createBrain`.
- `tools/sim-cli/mock-brain.ts`: the harness's offline villagers for `--brain mock` (the factory's `mock` answers only the health check). Deterministic from the run seed; reads the world only to pick lines true to what each villager holds: decisions (wander, work, start a conversation, follow a director goal, stay near the newcomer), conversation turns (pass on a held fact, say something not held, small talk), replies to the newcomer (the culprit's covering lie, else a clue the newcomer lacks), claims by matching offered fact statements, importance, reflection, referee.
- `package.json`: `sim` loads `.env`; new `sim:ollama`.

## Verified

- `npm run sim -- --brain mock` runs one day: 88 calls, no fallbacks, a summary at midnight (about a second).
- `runner.test.ts`: one day with the mock brain; the same seed gives the same hash and another seed a different one; a scripted 20-day run is solved; a crash is reported, not thrown; Ctrl-C; no mystery.
- A real day on `qwen2.5:1.5b` (`npm run sim:ollama -- --days 1`): 218 calls, avg 847 ms, p95 1510 ms, decisions 1102 ms, no fallbacks, about 3 minutes of wall time per game day.
- `npm run check` passes.

## Notes

- The first 30-day mock batch crashed on 4 of 10 seeds: villagers' memories went out of time order (an overheard memory took a later line's time without moving). Fixed in `src/sim/memory/conversations.ts` (`rememberOverheard` moves the memory to the end), with a test in `session.test.ts`.
- With 10-minute ticks, a step a villager plans starts at the next stop (decided 07:50, sets off 08:00).
- The first real-model batch had two calls of 593 s and 900 s that ended as `timeout`: the Mac had idle-slept for exactly that long (`pmset -g log`), and the 20-second timeout fired on waking. `keep-awake.ts` now starts `caffeinate -i -w <pid>` on macOS for any run with Ollama.
