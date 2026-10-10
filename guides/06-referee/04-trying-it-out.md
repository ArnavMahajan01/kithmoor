# Trying It Out: the Referee Eval

Covers: spec 118. Files: [tools/eval-referee.ts](../../tools/eval-referee.ts), [tools/referee-eval/cases.ts](../../tools/referee-eval/cases.ts), [tools/referee-eval/run.ts](../../tools/referee-eval/run.ts), [tools/fixtures/referee-cases.json](../../tools/fixtures/referee-cases.json). Tests: [run.test.ts](../../tools/referee-eval/run.test.ts). Last updated: 2026-10-11.

## What it does

`npm run eval:referee` asks the configured model about 22 odd things a villager might try and compares each answer with what a sensible referee should say. It needs a real model, so it is **not** part of `npm test` (the tests of the eval itself use a scripted brain). Like the other model scripts it starts Ollama if needed and stops it afterwards ([setup](../04-brain/07-trying-it-out.md)).

```
npm run eval:referee
npm run eval:referee -- --case fly-over-chapel     # just one
```

Each case in [referee-cases.json](../../tools/fixtures/referee-cases.json) says who is trying it and where, what they are holding, what they intend, the step the rules couldn't settle, and the expected answer (possible or not, and sometimes a property change such as "the reliquary becomes `broken`"). The cases include wading in the river for the ring, flying over the chapel, digging with bare hands, and breaking the reliquary lock with the shovel, plus teleporting, reading minds, eating a candle, setting the prayer book alight, and more. A test checks that every case uses real villagers, places, and things.

It prints one row per case and two scores:

- **Agreement**: how often the model's possible / not possible matches the expectation.
- **Property changes**: of the cases that expect a specific change, how many the model made. This is a softer check, reported separately.

Every call is written to `runs/<run>/calls.jsonl` like any other ([the log](../04-brain/04-queue-and-logs.md)).

## First result (2026-10-11, `qwen2.5:1.5b`)

All 22 answers came back as valid JSON, with **16 of 22 (73%)** agreeing, and **0 of 4** expected property changes made. The small model said yes to flying ("wade over the chapel walls"), to lighting a candle by breathing, and to eating a candle, said no to drinking from cupped hands, and wrote reasons that were sometimes nonsense. It never filled in `propertyChanges`. Nothing was tuned: this is the baseline. A bigger model and a prompt revision (bumping `referee@1`) are the next things to try, and the eval is how to tell whether they helped. Remember the cases and their expected answers are one person's judgement; a "disagreement" is a prompt to look, not proof the model is wrong.
