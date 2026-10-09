# 052c — Demo Script

- **Spec:** [052c-demo-script.md](../feature-specs/02-world-model/052c-demo-script.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `npm run demo` (`tsx tools/demo/main.ts`) walks the world model through one scenario and prints what happens, using only real sim functions. `--seed <whole number>` (default 42) and `--help` are supported.
- `tools/demo/demo.ts` has a pure `runDemo(seed): string[]`; `tools/demo/args.ts` has `parseDemoArgs` (`parseArgs` plus a Zod schema, returning a `Result`); `tools/demo/main.ts` only wires them together and prints.
- `tools/shared/starter-world.ts` builds the starter village world from content, ready for the real harness to reuse.
- Nine sections: the start of the world, the river → chapel route, what Tom sees, the chapel gathering with two lines of speech, Elda hearing nothing, the relic appearing when the reliquary opens, speech heard once, thinking and time (including the spoken-to case on its own), and invariants on a healthy and a broken world.
- Bad input prints a short message and the usage line and exits with code 1; no stack trace.

## Verified

- `demo.test.ts`: the same seed gives identical output, and only the seed line differs between seeds; all nine sections appear in order; the 23-minute route, the relic appearing, speech heard once, only Tom due after being spoken to, and both broken-world violations are in the output; no raw ids appear in villager-facing text.
- `args.test.ts`: defaults, `--seed 7` and `--seed=7`, `--help`, and rejection of a bad seed, unknown options, and stray arguments.
- Run by hand: `npm run demo` exits 0; `--seed 7` and `--help` work; `--bogus`, `--seed abc`, `--seed 1.5`, and a stray argument each print a message and exit 1.
- `npm run check` passes; lint's import-boundary rules accept the `tools/` imports.

## Notes

- A negative seed has to be written `--seed=-3`; `--seed -3` is reported as ambiguous by `parseArgs`.
- The demo moves the villagers and opens the reliquary by editing the world directly, because the actions phase doesn't exist yet. It says so in its output.
- `src/sim/test-world.ts` still exists for tests; the demo and the harness use `tools/shared/starter-world.ts`.
- No run logs, interactive mode, or model calls (per the spec's scope limits); `npm run sim` in phase 12 replaces this.
