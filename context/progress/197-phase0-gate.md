# 197 — Phase 0 Evaluation Gate

- **Spec:** [197-phase0-gate.md](../feature-specs/12-sim-harness/197-phase0-gate.md)
- **Status:** ⏳ In progress (not passed)
- **Date:** 2026-10-16

## The command

```bash
npm run sim:batch -- --seeds 1..10 --days 30 --brain ollama
```

The batch ends with the gate lines (`gateLines` in `tools/sim-cli/batch.ts`). On `qwen2.5:1.5b` on the author's laptop, one game day takes about 3 minutes with nobody playing and about 9–10 with the ask-everyone player (seed 1 of the small batch: 14 game hours in 8 minutes). A run stops once the mystery is solved, so the full gate is about 45 hours if every run went all 30 days, and more like 8–15 hours if solves come around day 5–10. On macOS the harness keeps the machine awake (`keep-awake.ts`).

## Results so far

### Offline brain (checks the measuring, not the model)

10 seeds × 30 days, ask-everyone player: 0 crashes, 0 stalled days, median leak day 3, 10/10 solved (mean day 3.2), hallucination rate 0.5% with 100% caught. All four ✓. The first such batch crashed 4 of 10 runs on day 4–5 (memories out of time order); fixed, see the 185 record.

### Dev model, `qwen2.5:1.5b`

| Run | Result |
|---|---|
| Seed 42, 1 day, ask-everyone (old fixture) | 218 calls, avg 847 ms, p95 1510 ms, decisions 1102 ms, 0 fallbacks, 0 failed calls. Leak day 1 (`npc:mara`). Hallucination rate 36% (47 of 129 fact claims), 100% caught. 3/4 required facts by midnight. 6 of 6 talk attempts refused (villager not there or busy). |
| Batch seeds 1–3 × 3 days, ask-everyone (stopped by the author after seed 2) | Seed 1: **solved on day 1 at 20:00**, leak day 1 (`npc:mara`), 421 calls, avg 1114 ms, p95 2688 ms, decisions 1565 ms, 0 fallbacks, hallucination rate 16% (100% caught). Seed 2 (stopped at day 2, 07:50): 3/4 facts by the end of day 1, leak day 1, 41 lies judged on day 1, hallucination rate 28% (100% caught), avg 730 ms, decisions 1131 ms, 0 fallbacks. Its report was rebuilt by replaying its call log to the stop point. Table: `runs/batch-2026-10-16-af468d/summary.txt`. |

## Findings

1. **The claim check accepts invented claims from anyone who holds the fact (blocks the gate).** `claims@1` on the small model matches most lines that mention the relic to some candidate fact, including questions and denials. When the speaker holds that fact, the claim is judged `valid` and the listeners learn it. So the "leak on day 1" was not Mara confessing: her "I've seen no unusual activity since the relic went missing" was read as "Mara took the relic"; Elda, now holding it, spread it with every question. The same gap handed the scripted player all four facts on day 1. Open question in the tracker.
2. **Busy villagers can't be talked to.** `isFreeToTalk` refuses a villager in any wait, and real-model villagers are nearly always in one. The fixture now retries every 10 minutes; open question in the tracker on whether the player should be able to interrupt.
3. **Idle sleep.** Two calls of 593 s and 900 s were the Mac sleeping (`pmset -g log`); fixed with `keep-awake.ts`.
4. Ctrl-C to a batch started through `with-ollama` (or a `pkill -f` matching both) also stops the wrapper, which stops Ollama and ends the run before it writes its report. The run's calls and events survive, so it can be rebuilt by replay; better would be for the wrapper to wait for its child on SIGINT.
5. The 088 check (the first decision isn't the slowest call) can now be read from any `calls.jsonl`.

## Next

Decide finding 1 (and 2), fix, then run the full 10 × 30 batch and record it here. `13-worker-bridge` waits until this record says passed.
