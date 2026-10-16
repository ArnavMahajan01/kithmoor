# Replays, Batches, Comparisons and the Phase 0 Gate

Covers: specs 184, 193–197. Files: [hash.ts](../../src/sim/hash.ts), [cli.ts](../../tools/sim-cli/cli.ts), [batch.ts](../../tools/sim-cli/batch.ts), [compare.ts](../../tools/sim-cli/compare.ts), the [harness-eval skill](../../.claude/skills/harness-eval/SKILL.md). Last updated: 2026-10-16.

## The world hash

`hashWorld(world)` (`src/sim/hash.ts`) is a 14-character fingerprint of a whole world: `stableJson` writes it with every object's keys sorted, so the same data always gives the same text, and `hashText` (cyrb53, from `@shared/hash`) hashes that. It is not secure and doesn't need to be: a run that diverges anywhere ends with a different hash. Every report keeps the final one.

## Replays

```bash
npm run sim -- --replay runs/2026-10-16-5-b0d14f
```

A replay reads the run's `config.json` (seed, days, mystery), `player.json` (the player's commands at the minutes they ran, so interactive games replay too) and `calls.jsonl`, and runs again with the **replay brain**, which answers each call with the logged reply, in order. It writes its own run folder, then compares its final hash with the original report's:

```
Replay matches: 16410f0a48aabf
```

A mismatch prints both hashes and exits with 1. It means the sim or the minds did something different with the same answers: find out why before trusting older runs. If a prompt or schema changed since, the replay brain stops with `replay_mismatch` instead (a call asked for something the log doesn't have); that is expected. A replay always starts from the beginning.

Replays work because nothing in a run depends on timing: the world is deterministic, the brain takes one call at a time in the order they are asked, and decisions are applied in villager id order.

## Batches

```bash
npm run sim:batch -- --seeds 1..10 --days 30 --brain ollama
```

The same run over each seed, one after another (`--seeds 1..10` or `--seeds 3,7,9`). By default every run has the [ask-everyone player](02-the-player.md#the-ask-everyone-fixture) (`--player-script none` for nobody). Each run's folder goes inside `runs/batch-<date>-<id>/`, and at the end one table is printed and written there (`summary.txt`, and `batch.json` for comparing):

```
seed  status    outcome       leak day  solved day  halluc.  caught  fallbacks  avg ms  decision ms  calls/day  stalled
1     finished  solved        4         5           0.0%     —       0          0       0            99.8       0
2     finished  solved        3         3           14.3%    100.0%  0          0       0            102.0      0
…
mean  0 crashed 10/10 solved  5.3       6.4         4.3%     100.0%  0.0        0       0            107.6      0.0
```

## The phase 0 gate

The table ends with the gate (spec 197): whether the AI core is good enough to build the game on.

```
Phase 0 gate:
  ✓ crashes 0, stalled days 0 (target 0)
  ✓ secret first leaked: median day 5 (target day 3 or later)
  ✓ solved by day 20: 10 of 10 (target 7)
  ✓ hallucination rate 4.3%, caught as rumours 100.0% (target 100%)
  · decision latency avg 0 ms, 107.6 calls per game day
```

A seed whose secret never leaked counts as leaking after the run ended, later than any day. The gate counts only when it is run on the dev model: with the offline brain, as above, it only shows that the loop and the numbers work. The results go in the tracker; a target that misses becomes an open question to fix before `13-worker-bridge`.

## Comparing

```bash
npm run sim:compare -- runs/batch-2026-10-16-dbd183 runs/batch-2026-10-16-a00bb9
```

Either side is a run folder (its report) or a batch folder (the mean over its seeds). Each metric shows A, B and B − A, with ▲ when the change is better and ▼ when it is worse:

```
metric                   A       B       B − A
solved (share of runs)   100.0%  100.0%  0.0%
solved day               6.7     6.4     -0.3 ▲
secret first leaked day  5.6     5.3     -0.3 ▼
hallucination rate       0.0%    4.3%    +4.3% ▼
…
```

Means only: with a real model one seed is noise, so compare batches, and say how many seeds a result rests on. The [harness-eval skill](../../.claude/skills/harness-eval/SKILL.md) has the routine for a before/after measurement, and the [prompt-change skill](../../.claude/skills/prompt-change/SKILL.md) uses it.
