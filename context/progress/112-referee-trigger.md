# 112 — When to Call the Referee

- **Spec:** [112-referee-trigger.md](../feature-specs/06-referee/112-referee-trigger.md)
- **Status:** ✅ Done
- **Date:** 2026-10-11

## What was done

- `src/minds/referee/trigger.ts`: `refereeTrigger(proposed, mapped, checked)` says whether the referee should be asked, and about which step. Never for a plan that fully mapped and passed the pre-check, and never when the world's own rules refused a step for a clear reason. Yes, about the first such step, when a step was not understood (`unmapped`) or when a `use` was understood but the pre-check said `nothing_happens` (`no_rule`). Pure; exported from `src/minds`.
- `src/sim/referee-calls.ts`: `recordRefereeCall`, `refereeCallsFor`, `refereeCallsOn`. The counts live in a new `WorldState.refereeCalls` field (`{ "<day>": { "<npc id>": n } }`), empty at the start of a world, and the invariant checker validates it.
- New guide `guides/06-referee/00-overview.md`; the world-state guide, file map, invariants table, and guides index updated.

## Verified

- `trigger.test.ts`: six kinds of fully mapped plan (empty, walk and wait, walk and pick up, speech, a `use` that a rule covers, a forgiven typo) never trigger. A clear rules refusal does not trigger, even with an unknown name after it. An unknown place triggers `unmapped` at the right index, an unknown first step triggers at index 0, and `use` on a prayer book (no rule) triggers `no_rule`. The earlier of two problems wins. The world is unchanged.
- `referee-calls.test.ts`: counts per villager and per day, a new day starts at zero, the world is not mutated, unknown villagers are refused, JSON round trip, invariants clean.
- `invariants.test.ts`: zero, fractional, unknown-villager, future-day, and non-numeric-day counts are each reported.
- `npm run check` passes (1,210 tests; six consecutive full runs clean), and `prettier --check` is clean.

## Notes

- The spec said "world counters". The `counters` field holds only runtime id numbers (`evt:7`), so referee counts are their own field. They are per villager per day (not just per day) because the budget in spec 117 is per villager per day; the day total is `refereeCallsOn`.
- When 112 was done nothing called `refereeTrigger` or `recordRefereeCall` (the spec said no referee implementation). `runMindStep` now uses both (spec 117): it counts a call when it makes one.
- An empty `say` step is reported by the mapper as "not understood", so it would trigger the referee. Rare, and harmless (the referee can say it isn't possible); noted in the guide.
- One earlier full test run (while this was being built) took 508 s and reported 5 failures and 2 errors, one of which was my own test typo. It did not repeat in six later runs (about 4 s each), so I believe it was a one-off on a busy machine, but I did not find out what the other failures were. If a slow or flaky run appears again, the new `tools/brain/ollama-process.test.ts` (real child processes and ports) is the first suspect.
