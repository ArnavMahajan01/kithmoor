# 187 — Run Directory

- **Spec:** [187-run-directory.md](../feature-specs/12-sim-harness/187-run-directory.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `tools/sim-cli/run-dir.ts`: `runs/<date>-<seed>-<6 hex>/` with `config.json` (checked by `RunConfigSchema`), `calls.jsonl` (the file call log), `events.jsonl`, `transcript.txt`, `report.json`, and `player.json` (the player commands that ran, at their minutes, which a replay needs). Readers for config, report and player.

## Verified

- `cli.test.ts`: every file exists after a run, the folder name has the date and seed, the config and report read back.
- `runs/` was already in `.gitignore`.
