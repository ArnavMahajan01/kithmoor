# 188 — Transcript Printer

- **Spec:** [188-transcript-printer.md](../feature-specs/12-sim-harness/188-transcript-printer.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `tools/sim-cli/transcript.ts`: events through `describeEvent` (no viewpoint) under a heading per minute; thoughts violet, speech white, system (scenes, claim checks, conversations, accusations) teal, refusals red. Colour only on a terminal, off with `NO_COLOR`, forced with `FORCE_COLOR`. `think_started` and successful `think_finished` are left out. An accusation shows how it was judged (transcript only).
- `--quiet` prints only the day summaries (and the first and last lines); `transcript.txt` always gets everything, plain.

## Verified

- `transcript.test.ts`, `cli.test.ts` (quiet output, no escape codes in the file).
- Read through real-model and mock transcripts: it reads like the `Game Plan.md` description of the harness (there is no literal example there).
