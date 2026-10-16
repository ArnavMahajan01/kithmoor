# 191 — Scripted Player

- **Spec:** [191-player-script.md](../feature-specs/12-sim-harness/191-player-script.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `tools/sim-cli/player-script.ts`: a JSON list of `{ at: "Day N HH:MM" | "Daily HH:MM", cmd }`, where `cmd` is any player command or the harness's `visit` (walk to wherever that villager is). `scheduleScript` gives the commands due over a run in time order; the loop stops at each one's minute. A `say` while the player is in a conversation is a line in it and the villager answers at player priority (`applyCommand` in runner.ts).
- `tools/fixtures/player-ask-everyone.json`: waits at the well from 06:00; twice a day visits Mara, Tom and Elda, tries to start a conversation every 10 minutes for most of an hour (busy villagers can't be talked to), each try asking about the relic; accuses Mara at 20:00 (`suspected` until all four facts are held, then `solved`).

## Verified

- `player-script.test.ts`; a scripted run is deterministic with the mock brain (same hash twice) and is solved (`runner.test.ts`).
- Mock batch, 10 seeds × 30 days: 10/10 solved, mean day 3.2.

## Notes

- `Daily` is an addition to the spec's format, so the fixture doesn't need 30 copies of each day. No branching.
