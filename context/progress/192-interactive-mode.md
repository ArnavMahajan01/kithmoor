# 192 — Interactive Mode

- **Spec:** [192-interactive-mode.md](../feature-specs/12-sim-harness/192-interactive-mode.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `tools/sim-cli/interactive.ts`: `--interactive` pauses on each full game hour and reads commands: `go`, `talk`, `say`, `give`, `take`, `drop`, `accuse`, `look`, `journal`, `wait <minutes>`, enter for the next hour, `quit`. Names match loosely. `parseLine` is pure; lines come through a `ReadLine` built on `node:readline`'s line stream, so piped lines aren't lost and the end of input quits.
- Typed commands go into `player.json`, so an interactive game replays.

## Verified

- `interactive.test.ts` (parsing); `cli.test.ts` plays a game from typed lines (look, walk, wait, speak, journal, a wrong accusation that ends the run) and replays it to the same hash.
- A solved ending by hand **with a real model** has not been played yet: that is for the author (`npm run sim:ollama -- --interactive --days 5`).
