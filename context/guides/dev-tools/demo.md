# The Demo Script (the terminal walkthrough)

Covers: spec 052c. Folder: [tools/demo/](../../../tools/demo/). Run it with `npm run demo`. Last updated: 2026-10-10.

## What it is for

A quick way to **see the world model work without a browser**. It builds the starter village and walks through one scripted scenario, printing what happens in nine labelled sections. It uses only real sim functions. It is the stand-in until the real harness (`npm run sim`, phase 12) exists.

## Running it

```
npm run demo                 # default seed 42
npm run demo -- --seed 7     # another starting world
npm run demo -- --seed=-3    # a negative seed needs the = form
npm run demo -- --help       # usage line
```

Bad input (an unknown option, a seed that isn't a whole number, a stray word) prints a short message plus the usage line and exits with code 1. No stack trace.

The same seed always prints exactly the same output.

## The nine sections

| # | Shows | Functions it exercises |
|---|---|---|
| 1 | The world at the start: time, where everyone is, who is due to think | `createWorld` (via `createStarterWorld`), `dueThinkers` |
| 2 | Shortest route river → chapel (23 minutes) | `findRoute` |
| 3 | What Tom sees at home | `perceive`, `renderPerception` |
| 4 | Mara, Tom, and the player at the chapel with two lines of speech, shown to Mara. The player's line contains quotes and a fake `You carry:` line to show it stays on one escaped line | `appendEvent`, `perceive` |
| 5 | Elda, at home, hears nothing | perception is per place |
| 6 | The relic is hidden while the reliquary is locked, visible once it's open | `visibleObjectsAt` |
| 7 | Speech is heard once: Mara looks again and hears nothing; then Tom says something new and she hears only that | `markPerceived` |
| 8 | Thinking and time: everyone thinks (nobody due), 29 minutes pass (nobody), one more minute (all due); then everyone thinks again and Tom is spoken to, so only he is due on the next tick | `scheduleNextThink`, `tick`, `dueThinkers` |
| 9 | Invariants: a healthy world, then a deliberately broken one with its two violations | `checkInvariants` |

Section 4 moves the villagers by editing the world directly, because walking does not exist yet. The output says so.

## How it's built

| File | Job |
|---|---|
| [main.ts](../../../tools/demo/main.ts) | Reads the command line, prints the lines, sets the exit code |
| [args.ts](../../../tools/demo/args.ts) | `parseDemoArgs`: Node's `parseArgs` plus a Zod check, returning a `Result` |
| [demo.ts](../../../tools/demo/demo.ts) | `runDemo(seed)`: the scenario, returned as a list of text lines (no printing, so it can be tested) |
| [tools/shared/starter-world.ts](../../../tools/shared/starter-world.ts) | `createStarterWorld(seed)` |

Tests ([demo.test.ts](../../../tools/demo/demo.test.ts), [args.test.ts](../../../tools/demo/args.test.ts)) check the output is identical for the same seed, that every section appears in order, and that the key facts are in the text (the 23-minute route, the relic appearing, speech heard once, only Tom due, both violations).

## Demo versus viewer

| | `npm run demo` | `npm run viewer` |
|---|---|---|
| Where | Terminal | Browser |
| Interactive | No, fixed scenario | Yes, you click and step |
| Best for | Quick proof everything works; copy-paste output | Understanding what's going on by looking around |
