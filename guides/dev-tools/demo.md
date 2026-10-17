# The Demo Script (the terminal walkthrough)

Covers: specs 052c, 056b, 061b, 070b. Folder: [tools/demo/](../../tools/demo). Run it with `npm run demo`. Last updated: 2026-10-17.

## What it is for

A quick way to **see the world model work without a browser**. It builds the starter village and walks through one scripted scenario, printing what happens in fifteen labelled sections. It uses only real sim functions. It was the stand-in until the real harness existed; for running the village over days, use `npm run sim` ([12-sim-harness](../12-sim-harness/00-overview.md)). The demo stays as a short scripted tour of the world model's parts.

## Running it

```
npm run demo                 # default seed 42
npm run demo -- --seed 7     # another starting world
npm run demo -- --seed=-3    # a negative seed needs the = form
npm run demo -- --help       # usage line
```

Bad input (an unknown option, a seed that isn't a whole number, a stray word) prints a short message plus the usage line and exits with code 1. No stack trace.

The same seed always prints exactly the same output.

## The fifteen sections

| # | Shows | Functions it exercises |
|---|---|---|
| 1 | The world at the start: time, where everyone is, who is due to think | `createWorld` (via `createStarterWorld`), `dueThinkers` |
| 2 | Shortest route river → chapel (23 minutes) | `findRoute` |
| 3 | What Tom sees at home | `perceive`, `renderPerception` |
| 4 | Mara, Tom, and the player at the chapel with two lines of speech, shown to Mara. The player's line contains quotes and a fake `You carry:` line to show it stays on one escaped line | `appendEvent`, `perceive` |
| 5 | Elda, at home, hears nothing | perception is per place |
| 6 | The relic is hidden while the reliquary is locked. Mara unlocks it with the key and Tom opens it (real `use` actions), and the relic appears | `execUse`, `visibleObjectsAt` |
| 7 | Speech is heard once: Mara looks again and hears nothing; then Tom says something new and she hears only that | `markPerceived` |
| 8 | Thinking and time: everyone thinks (nobody due), 29 minutes pass (nobody), one more minute (all due); then everyone thinks again and Tom is spoken to, so only he is due on the next tick | `scheduleNextThink`, `tick`, `dueThinkers` |
| 9 | Invariants: a healthy world, then a deliberately broken one with its two violations | `checkInvariants` |
| 10 | Walking: Mara sets off for the square (8 minutes) and is still at the chapel right after; 7 minutes later she still hasn't arrived; one more and she is at the square, with `moved` then `arrived` logged. A repeat walk and a walk to an unknown place are refused in words | `execMoveTo`, `tick` |
| 11 | Picking up, dropping, and giving, with Tom at the chapel: the reliquary is too heavy, the rope isn't here, a candle is picked up (and he is busy for a minute), dropped into the open reliquary, the relic is picked up and given to the newcomer, and two gifts and drops are refused in words | `execPickUp`, `execDrop`, `execGive` |
| 12 | Speaking and waiting: Mara walks to the chapel, Tom says a line that she hears and Elda doesn't, a 400-character line is cut to 280, Tom waits 30 minutes "fishing" (a second wait is refused), and a 1-minute wait becomes 5 | `execSay`, `execWait`, `perceive` |
| 13 | Using things: a use with no matching rule is refused, a candle is snuffed out, Tom closes the reliquary and Mara locks it with the key, and Tom can't open it again | `execUse` |
| 14 | A plan, an interruption, and the story so far: Elda plans to walk to the tavern, pick up the bread, and eat it; the plan runs over several ticks, ends with her due to think, and is told as sentences. Then Tom waits two hours fishing and Mara speaks to him, which cuts the wait short and starts a conversation between them | `setPlan`, `tick`, `describeEvent`, `performAction` |
| 15 | Needs: a villager who never sleeps goes from 80 energy to 5 after 15 hours and 0 after 16; Tom, tired, sleeps four hours and wakes with 68 | `tick`, `execWait` |

Section 4 moves the villagers by editing the world directly, to keep the scene short. Sections 6 and 10 to 15 use the real actions.

## How it's built

| File | Job |
|---|---|
| [main.ts](../../tools/demo/main.ts) | Reads the command line, prints the lines, sets the exit code |
| [args.ts](../../tools/demo/args.ts) | `parseDemoArgs`: Node's `parseArgs` plus a Zod check, returning a `Result` |
| [demo.ts](../../tools/demo/demo.ts) | `runDemo(seed)`: the scenario, returned as a list of text lines (no printing, so it can be tested) |
| [tools/shared/starter-world.ts](../../tools/shared/starter-world.ts) | `createStarterWorld(seed)`, re-exported from [src/bridge/starting-world.ts](../../src/bridge/starting-world.ts) |

Tests ([demo.test.ts](../../tools/demo/demo.test.ts), [args.test.ts](../../tools/demo/args.test.ts)) check the output is identical for the same seed, that every section appears in order, and that the key facts are in the text (the 23-minute route, the relic appearing, speech heard once, only Tom due, both violations).

## Demo versus viewer

| | `npm run demo` | `npm run viewer` |
|---|---|---|
| Where | Terminal | Browser |
| Interactive | No, fixed scenario | Yes, you click and step |
| Best for | Quick proof everything works; copy-paste output | Understanding what's going on by looking around |
