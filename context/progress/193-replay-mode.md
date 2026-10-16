# 193 — Replay Mode

- **Spec:** [193-replay-mode.md](../feature-specs/12-sim-harness/193-replay-mode.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `--replay <runDir>`: reads the run's config, `player.json` and `calls.jsonl`, runs again with the replay brain, writes its own run folder, and compares the final hash with the original report (`Replay matches: …`, or a mismatch and exit code 1).

## Verified

- A 12-day scripted mock run replayed to the same hash (`16410f0a48aabf`); `runner.test.ts` and `cli.test.ts` replay scripted and interactive runs.

## Notes

- A changed prompt or schema makes an old replay stop with `replay_mismatch`; that is expected.
