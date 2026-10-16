# 186 — Harness Arguments

- **Spec:** [186-cli-args.md](../feature-specs/12-sim-harness/186-cli-args.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `tools/sim-cli/args.ts`: `--days`, `--seed`, `--brain mock|ollama`, `--mystery <id|none>`, `--out`, `--quiet`, plus `--player-script` (191), `--interactive` (192), `--replay` (193) and `--help`, with `node:util` `parseArgs` and a Zod schema. Bad input prints the problem and the usage.
- Without `--brain`, `BRAIN_PROVIDER` from `.env` is used; `replay` is only reachable through `--replay`, and `cloud` is refused with a clear message.

## Verified

- `npm run sim -- --days 3 --seed 42` works.
- `args.test.ts`: defaults, every option, bad values, and the combinations that are refused.
