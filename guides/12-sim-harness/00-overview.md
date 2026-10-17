# The Sim Harness: Overview

Covers: specs 184–197 (the whole `12-sim-harness` phase). Folder: [tools/sim-cli/](../../tools/sim-cli). Last updated: 2026-10-17.

## In one paragraph

The **harness** runs the whole village in a terminal, with no screen: `npm run sim`. It builds the phase 0 world, applies the mystery, and moves time on in 10-minute ticks to the day you asked for. At each stop it runs everything the game will run: the tick, the player's commands, every villager due to think, conversations, and the background work (claim checks, reflections, importance). It prints what happens as a readable, coloured transcript, prints a **summary at each midnight**, and writes a **run folder** with every model call, every event and a `report.json` of numbers. The player can be nobody, a **script** of timed commands, or **you**, typing (`--interactive`). Any run can be **replayed** from its own model replies, and must end with the same **world hash**. **Batches** run several seeds and print one table, which ends with the **phase 0 gate**; **compare** shows what a change did. The harness is how the project measures whether the villagers are any good.

## The commands

| Command | What it does | Guide |
|---|---|---|
| `npm run sim -- --days 3 --seed 42` | One run, with the brain from `.env` | [01](01-running-and-reading.md) |
| `npm run sim -- --brain mock` | The same with the offline villagers (instant, no model) | [01](01-running-and-reading.md) |
| `npm run sim:ollama -- --days 1` | With Ollama, started and stopped for you | [01](01-running-and-reading.md) |
| `npm run sim -- --player-script tools/fixtures/player-ask-everyone.json` | A scripted player | [02](02-the-player.md) |
| `npm run sim -- --interactive` | You play, by typing, on each game hour | [02](02-the-player.md) |
| `npm run sim -- --replay runs/<dir>` | Runs a past run again and checks its hash | [03](03-replay-batch-compare.md) |
| `npm run sim:batch -- --seeds 1..10 --days 30` | Many seeds, one table, the gate | [03](03-replay-batch-compare.md) |
| `npm run sim:compare -- <runA> <runB>` | The numbers side by side, and the change | [03](03-replay-batch-compare.md) |

Every option: `npm run sim -- --help`.

## The flow

```
 parseSimArgs (args.ts)                        --days --seed --brain --mystery --out --player-script
        │                                      --interactive --replay --quiet
        ▼
 simulate (cli.ts): run folder, config.json, the brain (brains.ts)
        │
        ▼
 runSim (runner.ts)
        │   startingWorld(seed, mystery) (src/bridge/starting-world.ts): the starter village + applyMysterySeed
        │   loop until Day N+1 00:00, or the mystery has an outcome:
        │     stop = next 10 minutes, or the next player command, or the next pause
        │     tick ─▶ (midnight? day summary) ─▶ player commands due ─▶ pause (interactive)
        │       ─▶ runMindStep ─▶ runConversationStep ─▶ runBackgroundWork
        │     after each: new events ─▶ events.jsonl + transcript (transcript.ts)
        │   every model call ─▶ calls.jsonl, and counted for the day it was made
        ▼
 report.json (report.ts): day summaries, totals, leak day, solved day, hallucination rate, final hash
 player.json: the player commands that ran, at their times (a replay runs these)
```

## What each spec added

| Spec | What | Guide |
|---|---|---|
| 184 | The `harness-eval` skill: running and comparing runs the same way every time | [03](03-replay-batch-compare.md) |
| 185 | The runner: world + mystery, the brain, the loop in 10-minute ticks | [01](01-running-and-reading.md) |
| 186 | Command-line options, checked with Zod | [01](01-running-and-reading.md) |
| 187 | The run folder | [01](01-running-and-reading.md) |
| 188 | The transcript: grouped by minute, coloured, mirrored to `transcript.txt` | [01](01-running-and-reading.md) |
| 189 | The day summary at each midnight | [01](01-running-and-reading.md) |
| 190 | `report.json`, checked against a schema | [01](01-running-and-reading.md) |
| 191 | Scripted players, and the ask-everyone fixture | [02](02-the-player.md) |
| 192 | Interactive mode | [02](02-the-player.md) |
| 193 | Replays, checked by world hash | [03](03-replay-batch-compare.md) |
| 194 | `hashWorld` in `src/sim/hash.ts` | [03](03-replay-batch-compare.md) |
| 195 | Batch runs over seeds | [03](03-replay-batch-compare.md) |
| 196 | Comparing two runs or two batches | [03](03-replay-batch-compare.md) |
| 197 | The phase 0 gate | [03](03-replay-batch-compare.md) |

## What the harness found

The first 30-day batch crashed on 4 of 10 seeds: a villager's memories went out of time order. Someone who overheard a conversation, did something, then overheard another line of it, had their "Overheard…" memory take the later time while staying where it was in the stream. Short tests never got there. It is fixed in `rememberOverheard` ([memories](../07-memory/01-memories-and-observations.md)), with a test.

## File map

| File | What it does |
|---|---|
| [main.ts](../../tools/sim-cli/main.ts) | `npm run sim`: reads the options, Ctrl-C stops at the next stop |
| [args.ts](../../tools/sim-cli/args.ts) | The options and the usage text |
| [cli.ts](../../tools/sim-cli/cli.ts) | One run from options: the folder, the brain, the hooks, a replay's hash check |
| [runner.ts](../../tools/sim-cli/runner.ts) | `runSim`, the loop; `applyCommand` for the player's commands. The game's worker runs the same steps on a real-time clock ([13-worker-bridge](../13-worker-bridge/00-overview.md)) |
| [brains.ts](../../tools/sim-cli/brains.ts) | The brain for `mock`, `ollama` or `replay`, one call at a time |
| [mock-brain.ts](../../tools/sim-cli/mock-brain.ts) | The offline villagers |
| [transcript.ts](../../tools/sim-cli/transcript.ts) | Events as lines, colours, the day summary block |
| [report.ts](../../tools/sim-cli/report.ts) | Day summaries, totals, the report schema |
| [run-dir.ts](../../tools/sim-cli/run-dir.ts) | The run folder: names, writers, readers |
| [player-script.ts](../../tools/sim-cli/player-script.ts), [player-script-file.ts](../../tools/sim-cli/player-script-file.ts) | Player scripts and their schedule; reading one from a file |
| [interactive.ts](../../tools/sim-cli/interactive.ts) | Typed commands, `look`, `journal` |
| [batch.ts](../../tools/sim-cli/batch.ts), [batch-main.ts](../../tools/sim-cli/batch-main.ts) | `npm run sim:batch`: runs the seeds and writes the batch folder |
| [compare.ts](../../tools/sim-cli/compare.ts), [compare-main.ts](../../tools/sim-cli/compare-main.ts) | `npm run sim:compare`: reads run or batch folders |
| [table.ts](../../tools/sim-cli/table.ts) | The pure parts (no files, so the guide map can use them): rows, the batch table, the gate lines, the comparison |
| [keep-awake.ts](../../tools/sim-cli/keep-awake.ts) | Keeps a Mac awake (`caffeinate`) while a run uses Ollama |
| [hash.ts](../../src/sim/hash.ts) | `stableJson`, `hashWorld` |
| [player-ask-everyone.json](../../tools/fixtures/player-ask-everyone.json) | The scripted player the batch uses |

Tests sit next to each file (`*.test.ts`); `runner.test.ts` and `cli.test.ts` run whole villages with the offline brain, including a solved mystery, a replay, and an interactive game.
