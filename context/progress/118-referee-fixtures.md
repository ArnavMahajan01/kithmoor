# 118 — Referee Test Fixtures

- **Spec:** [118-referee-fixtures.md](../feature-specs/06-referee/118-referee-fixtures.md)
- **Status:** ✅ Done
- **Date:** 2026-10-11

## What was done

- `tools/fixtures/referee-cases.json`: 22 cases (the four the spec names, plus teleporting, mind reading, eating a candle, burning the prayer book, cutting a rope, and others), each with who and where, what they hold, the intent, the step the rules couldn't settle, and the expected answer (possible or not, and sometimes a property change).
- `tools/referee-eval/cases.ts` (Zod schema, `parseCases`, `buildCaseWorld`, `requestFor`), `tools/referee-eval/run.ts` (`runCase`, `runRefereeEval`, `formatTable`), `tools/eval-referee.ts` (the command; `--case <id>` runs one) and the script `npm run eval:referee`, which starts Ollama if needed and stops it afterwards. Not part of `npm test`.

## Verified

- `run.test.ts` (12 tests, scripted brain): the file has at least 20 cases with unique ids, the four named ones with the right expectations, both possible and impossible cases, only real villagers, places, and things, valid worlds, and only vocabulary properties; bad files are rejected; a perfect referee scores 100% with every property change met; disagreement, a missed property change, and a failed call are scored and shown; the table has a row per case and a score.
- **Real model:** `npm run eval:referee` against `qwen2.5:1.5b` printed the per-case table and a score: **16 of 22 (73%)** agree, **0 of 4** expected property changes made, all 22 replies valid JSON. Ollama was started and stopped by the command.
- `npm run check` passes.

## Notes

- The expected answers are my judgement, written without seeing any model output; several (wading, swimming, dig with bare hands) are matters of opinion. Treat a disagreement as something to look at.
- With `qwen2.5:1.5b` the referee says yes to flying and eating a candle, and never fills in property changes. That is the baseline for trying a bigger model or revising `referee@1`.
