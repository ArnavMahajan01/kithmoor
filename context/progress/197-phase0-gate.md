# 197 — Phase 0 Evaluation Gate

- **Spec:** [197-phase0-gate.md](../feature-specs/12-sim-harness/197-phase0-gate.md)
- **Status:** ✅ Passed with known issues (the author's decision, 2026-10-17)
- **Date:** 2026-10-16 (claim-check fix 2026-10-17)

## Decision (2026-10-17)

The author accepted the gate as **passed with known issues** so the build can move on to `13-worker-bridge`. Two targets missed on the full batch (below): the secret leaked at a median of day 2 (target day 3 or later) and 4 of 10 seeds were solved by day 20 (target 7). Crashes, stalls and hallucination catching passed. The misses are about the mystery's fairness on a small model (`src/minds` and the talk rules), and nothing in phases 13–21 depends on them.

Deferred, due before phase 22 (dialogue) and at the latest before phase 30 (full cast), then the 10 × 30 batch is run again:
1. Mara's secret guard: her line is checked before it is said (`lineSupportsFact` on her `will_lie` facts) and she deflects unless a confession is earned; when it is earned is an open question.
2. Busy villagers: decide whether the player can interrupt a wait (open question), then check why Elda's clue (`fact:mara-argued-agent`) rarely reaches the player.
3. The claim support rule: a fact about things only (no actors) must name all its things in the sentence ("keep the relic hidden" must not match "the relic is hidden under the loose stone of the old well").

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

## Fix for finding 1 (2026-10-17)

The author chose: skip questions, check the line's words in code, and a stricter prompt.

- `src/minds/claims/support.ts`: `assertedText` drops every sentence with a "?" before the prefilter, so a line of only questions costs no call. `lineSupportsFact` keeps a model's match only if one remaining sentence names every actor the fact is about and one of its things or places ("I" = speaker, "you" = the one spoken to), uses one of its cue words (matched by stem), and denies it ("never", "not", "-n't" up to three words before) exactly when the fact's statement is a denial. Dropped matches are logged at debug; null claims still become rumours.
- `Fact.cues` (optional, `src/sim/knowledge/facts.ts`): the words that say a fact. Every stolen-relic fact has them; without them the statement's own words are used, minus names and small words.
- `claims@2` (`src/minds/prompts/claims.ts`): questions are never claims, naming the same people is not enough, a denial doesn't state the fact it denies, plus three examples about a made-up cart.

**Checked:**
- Tests: `support.test.ts` (questions, the logged leak line, "taking care of it", denials, a far-off "can't", stems, every content fact's statement supports itself) and two new `extract.test.ts` cases. typecheck, lint, format and all 1823 tests pass.
- Offline gate, 10 seeds × 30 days: unchanged (0 crashes, median leak day 3, 10/10 solved by day 4, hallucinations 0.5%, 100% caught).
- The logged real-model claim calls (536 calls from the four 2026-10-16 runs), re-checked with the new code rule (no model needed): 253 calls would now be skipped, and of the 464 fact matches in the rest, 11 survive, mostly Tom about his own debt and being near the chapel. None is Mara's secret.
- Not yet: the new prompt on a real model. Its effect can only be measured by running it.

## The after run (2026-10-17)

`npm run sim:batch -- --seeds 1..3 --days 3 --brain ollama` (`runs/batch-2026-10-16-51ebee`), with the model on a desktop GPU reached through an SSH tunnel (so latencies are much lower than on the laptop): 0 crashes, 0 failed calls, 0 fallbacks, avg 244 ms per call, decisions 384 ms, about 400 calls per game day, about 5 minutes per 3-day run.

| | before (`batch-2026-10-16-af468d`, `claims@1`) | after (`claims@2` + support check) |
|---|---|---|
| secret leaked | day 1 in both runs | never in seeds 1 and 3; day 1 in seed 2 |
| solved | seed 1 on day 1 at 20:00 | none in 3 days (mystery facts known by day 3: 2, 0, 1 of 4) |
| claim calls with no fact matched | 4% | 21% |

Seed 2's leak: Mara said "The relic was indeed taken last night, and I've been keeping a close eye on the area." It named her ("I've"), the relic and a cue word, so it passed. Fixed the same day: the actors a fact is about must be named in the six words before the cue word. Re-checked over all 1,429 logged claim calls (both prompt versions): 59 fact matches survive, none of them Mara saying her secret.

`hallucinated` now reads 0%: a match the line doesn't carry is dropped before judging, so invented matches no longer become rumours (claims with no fact still do). The gate's "caught as rumours" line shows "—" for that reason; nothing reaches knowledge either way.

Not solved in 3 days is expected now the mystery can't be had from one bad match; whether the scripted player solves 7 of 10 by day 20 is what the full batch measures.

## The full gate batch (2026-10-17)

10 seeds × 30 days, ask-everyone player, `qwen2.5:1.5b` on a desktop GPU (RTX 5090) through an SSH tunnel, one batch per seed run in parallel (`OLLAMA_NUM_PARALLEL=10`, `OLLAMA_CONTEXT_LENGTH=8192`). Folders `runs/batch-2026-10-16-{819fa7,6812dc,38450f,06edee,abca14,5cce70,fc5491,994de4,954264,0494f6}` (seeds 1–10). About 4h45m wall time; 10 calls at once made each call about 5× slower (1.3 s avg, decisions 2.2 s) for about 1.5× more total throughput, with the GPU only about half busy (Ollama used about 13 of 48 CPU cores).

| seed | outcome | leak day | solved day |
|---|---|---|---|
| 1 | open | 1 | — |
| 2 | solved | 2 | 19 |
| 3 | open | 3 | — |
| 4 | open | 1 | — |
| 5 | solved | 3 | 7 |
| 6 | solved | 2 | 22 |
| 7 | solved | 1 | 7 |
| 8 | solved | 3 | 5 |
| 9 | open | 2 | — |
| 10 | solved | 4 | 22 |

Gate lines:
- ✓ crashes 0, stalled days 0
- ✗ secret first leaked: median day 2 (target 3 or later)
- ✗ solved by day 20: 4 of 10 (target 7); 6 of 10 by day 30
- ✓ hallucination rate 0.1%, caught as rumours 100%
- · decisions avg 2.2 s with 10 runs sharing the GPU, 437 calls per game day
- 2 failed calls in about 60,000 (a referee number given as true/false; a claim confidence above 1), both skipped as designed

### Findings

1. **Mara tells the hiding place (the leak target).** In 9 of 10 seeds the first leak is `fact:relic-under-well`, and in most of them Mara really says it, often while denying everything else: "If you must ask, the relic is hidden under the loose stone of the old well." (seed 7, day 1); "Elda, the relic is hidden under the loose stone of the old well." (seed 4, day 1). This is the small model not keeping a `will_lie` secret, not the claim check. One leak was the claim check: "I will tend to the chapel and keep the relic hidden until I decide what to do." (seed 1, day 1) matched the fact with only the relic named, because a fact about things alone needs only one of its things named; it should need all of them (relic and well).
2. **Elda's clue rarely reaches the player (the solve target).** Every unsolved seed had 3 of 4 clues for most of the month. The missing one is `fact:mara-argued-agent` (Elda's) in seeds 1, 3 and 9, and `fact:key-on-maras-belt` in seed 4. Seeds 6 and 10 got Elda's clue only on day 22. Elda holds it from the start and has an `approach` nudge for it; whether busy villagers (finding 2 above) or her never raising it is the cause needs a look at those runs.
3. Throughput: with this server, one Ollama instance doesn't use the GPU fully under 10 parallel runs; two or three instances on different ports would likely be faster next time.

### Next

Decide how Mara should keep (and eventually give up) her secret, look into why Elda's clue doesn't reach the player (and decide the busy-villager question), fix the things-only subject rule, then re-run the batch. `13-worker-bridge` still waits.

## Earlier next steps

1. (Done above.) A few short real-model runs on the fix (the `prompt-change` after run; the 2026-10-16 runs are the before), e.g. `npm run sim:batch -- --seeds 1..3 --days 3 --brain ollama`, then `npm run sim:compare` against `runs/batch-2026-10-16-af468d`.
2. Decide finding 2 (busy villagers).
3. The full 10 × 30 batch, recorded here. `13-worker-bridge` waits until this record says passed.


## Gate repairs and author-directed deferral (2026-10-26)

Code repairs are verified in [the follow-up record](phase0-gate-repairs.md): complete things-only subjects, interruptible player waits, lexical deliberate-secret guard, earned-confession policy and grounded reply retention. This does not replace the historical quality results above. The author prohibited local model evaluations and deferred the two long batches until the external RTX5090 server is available, while explicitly directing continuation of the remaining implementation. No current quality pass or improved solve/leak rate is claimed.
