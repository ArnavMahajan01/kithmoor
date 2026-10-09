# 052c — Demo Script

See the world model working in the terminal before the real harness exists. Continues 052; no later spec is renumbered.

## Implementation

1. Create `tools/shared/starter-world.ts` that builds the starter village world from content (`createWorld` with the starter locations, edges, objects, placements, and villagers) for a given seed.

2. Create `tools/demo/demo.ts` with a pure `runDemo(seed): string[]` that returns the output lines, `tools/demo/args.ts` with `parseDemoArgs` (`--seed`, default `42`, and `--help`, using `parseArgs` and a Zod schema), and `tools/demo/main.ts` that wires them together and prints.

3. `runDemo` walks one scenario using only real sim functions, with a labelled section for each step:
   - the world at the start and who is due to think
   - the route from `loc:river` to `loc:chapel`
   - what Tom sees at home, as prompt text
   - Mara, Tom, and the player gathered at the chapel (moved by hand, as there are no actions yet) with two lines of speech, shown to Mara
   - Elda at home hearing nothing
   - the relic hidden while the reliquary is locked, then visible once it is open
   - Mara perceiving again after `markPerceived`: the speech is not repeated
   - thinking: everyone thinks and nobody is due, time passes to when they are due, and one villager who is spoken to is due on the next tick while the others are not
   - invariants: a healthy world, then a deliberately broken one

4. Add the npm script `demo` that runs `tsx tools/demo/main.ts` (`npm run demo -- --seed 7`).

5. Add tests for `runDemo` and `parseDemoArgs`: the same seed gives identical output, and the output contains each key fact (the 23-minute route, the relic appearing, speech heard once, the violations).

## Scope Limits

- the demo only wires up and prints; no game logic lives in `tools/`
- no run logs, no interactive mode, no model calls (the real harness in `12-sim-harness` replaces this)

## Check When Done

- `npm run demo` prints every section and exits with code 0
- `npm run demo -- --seed 7` runs, and `npm run demo -- --bogus` prints a short usage message and exits non-zero
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
