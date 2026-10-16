# Running the Harness and Reading a Run

Covers: specs 185–190. Files: [runner.ts](../../tools/sim-cli/runner.ts), [args.ts](../../tools/sim-cli/args.ts), [brains.ts](../../tools/sim-cli/brains.ts), [mock-brain.ts](../../tools/sim-cli/mock-brain.ts), [transcript.ts](../../tools/sim-cli/transcript.ts), [report.ts](../../tools/sim-cli/report.ts), [run-dir.ts](../../tools/sim-cli/run-dir.ts). Last updated: 2026-10-16.

## A first run

```bash
npm run sim -- --brain mock                  # one day, seed 42, offline villagers: about a second
npm run sim -- --days 3 --seed 7             # the brain from .env (BRAIN_PROVIDER)
npm run sim:ollama -- --days 1               # Ollama started for the run and stopped after
```

| Option | Default | Meaning |
|---|---|---|
| `--days <n>` | 1 | Run until midnight at the end of day n |
| `--seed <n>` | 42 | The world's seed (and the offline villagers') |
| `--brain mock\|ollama` | `BRAIN_PROVIDER` | Which brain answers. `replay` comes only through `--replay` |
| `--mystery <id\|none>` | `stolen-relic` | The mystery applied, or none |
| `--out <dir>` | `runs` | Where run folders go |
| `--quiet` | off | Print only the day summaries |

Bad input prints what was wrong and the usage, never a stack trace. If `.env` says `ollama` and Ollama isn't running, the run still goes: every call fails with `network`, every villager takes the fallback, and the summary says so. That is a setup problem, not a result.

## The loop

`runSim` keeps one world and moves it on, stop by stop, until `Day N+1 00:00` or until the mystery has an outcome. A stop is the next 10-minute mark (`TICK_MINUTES`), or the minute a player command is due, or (interactive) the next full hour, whichever comes first. At each stop:

1. `tick` moves the clock to the stop (walks finish, plans advance, the timeline and the director run, reflections are queued at bedtime).
2. If the day changed, yesterday's summary is printed.
3. The player's commands due now are carried out; in interactive mode, you type yours.
4. `runMindStep`: every villager due to think decides.
5. `runConversationStep`: every conversation whose next line is due gets it.
6. `runBackgroundWork`: claim checks on new speech, queued reflections, importance scoring.

After each step the new events go to `events.jsonl` and the transcript. Because a decision is applied at the stop it was asked for, a step a villager plans starts at the next stop: with 10-minute ticks, "I'll head to the well" at 07:50 sets off at 08:00.

With `ollama`, on a Mac, `npm run sim` and `sim:batch` start `caffeinate -i -w <pid>` ([keep-awake.ts](../../tools/sim-cli/keep-awake.ts)) so the machine doesn't idle-sleep under a run that takes hours. Before that, the first real batch had two calls "take" 593 s and 900 s: exactly two idle sleeps, after which the 20-second timeout fired on waking.

A crash anywhere in the loop is caught: the run ends with status `crashed`, the stack in the report, and the summary of the day it stopped in. Ctrl-C stops at the next stop and still writes the report.

## The brains

All three sit behind the same layers as in the game (queue → call log → adapter), with one call at a time, so the order of calls never depends on timing. That is what makes a replay possible.

- **`ollama`**: the real model (`createBrain`).
- **`mock`**: the harness's offline villagers (`createHarnessMockBrain`). Not a mind: it reads the world (which no model sees) only to give lines true to what each villager holds. Villagers wander, work, and start conversations; in a conversation they sometimes pass on a fact they hold (never one they keep secret), sometimes say something they don't hold (false gossip, or a guess that happens to be true), and otherwise make small talk. Asked by the newcomer about the relic, the culprit gives the false fact that denies her secret ("Mara never touched the relic"), and the others give a clue the newcomer doesn't have yet. A pinned "Go and find the newcomer at …" goal sends them there. Claims are found by matching an offered fact's statement in the line. Everything is drawn from a generator seeded with the run seed and the call, so the same seed gives the same run. Use it to check the loop and the numbers, never the quality of the villagers.
- **`replay`**: a past run's replies, in order (see [03](03-replay-batch-compare.md)).

## The transcript

`transcriptLines` turns events into lines with `describeEvent` (from no one's point of view), under a heading each time the minute changes:

```
── Day 1, 09:10 ──
  Tom thought: "The newcomer is here. I'll stay a while."
    Intent: stay near the newcomer
    Plan:
      ✓ wait 31 minutes, watching the newcomer
  The newcomer said to Tom: "What do you know about the missing relic?"
  Tom said to the newcomer: "Someone carried a lantern near the old well at midnight."
    ✓ fact:lantern-at-well
```

Thoughts are violet, speech white, the system (scenes, claim checks, conversations starting and ending, accusations) teal, refusals red. Colour is on in a terminal, off when piped or with `NO_COLOR`, forced with `FORCE_COLOR`. `think_started`, and `think_finished` for a decision that worked, are left out as noise; a failed one stays ("Mara could not think it through", the fallback). An accusation shows how it was judged, which only the transcript does: villagers see the accusation, not the judging. The same lines, without colour, go to `transcript.txt`, whatever `--quiet` says.

## The day summary

At each midnight (and for the day a run stops in):

```
═══ Day 5 summary ═══
  model calls     118 (decision 96, claims 16, reply 4, importance 2)
  latency         avg 812 ms · p95 1503 ms · decisions avg 790 ms
  fallbacks       0    referee calls 0
  facts learned   2    rumours 0    lies 2
  claims          valid 1 · hallucinated 0 (caught 0) · mistaken 0 · unverified 0
  mystery         4/4 required facts · director nudges 1
  villagers       253 things done
```

Every number is counted, never guessed. Calls are counted on the game day they were made (the call log feeds `CallRecord`s); fallbacks are `think_finished` events with `ok: false`; claims, lies and caught hallucinations come from `claim_checked` events; facts learned are knowledge entries learned that day from someone or by seeing it (not from the seed); rumours are `world.rumors` first said that day; progress is the mystery's record for the day; nudges are the director's log. A day where no villager did anything is **stalled**.

## The run folder

`runs/<date>-<seed>-<six hex>/` (gitignored):

| File | What |
|---|---|
| `config.json` | Seed, days, brain, mystery, player script and its commands, tick size, and what it replays |
| `calls.jsonl` | Every model call (the [call log](../04-brain/04-call-log-and-replay.md)) |
| `events.jsonl` | Every event, one per line |
| `transcript.txt` | The transcript, plain |
| `player.json` | The player commands that ran, at the minute they ran |
| `report.json` | The numbers, below |

## The report

`report.json` is checked against `RunReportSchema` before it is written. Besides the day summaries and their totals (with latencies over every call, `callsPerDay`, `stalledDays`):

| Field | Meaning |
|---|---|
| `status`, `error` | `finished` or `crashed`, and the stack |
| `outcome` | `solved`, `wrong`, `abandoned`, or null if the mystery is still open |
| `finalTime`, `finalHash` | When it stopped, and `hashWorld` of the world then |
| `secretFirstLeakedDay`, `secretLeakedBy` | The first day anyone other than the culprit held one of her secrets, not from the seed, and from whom (a villager, `player`, or `witnessed`: the director's reveal counts too). A rumour is never a leak: rumours are not knowledge |
| `solvedByScriptDay` | The day a scripted player's accusation was judged `solved` |
| `hallucinationRate` | Hallucinated claims (a true fact said by someone who didn't hold it) out of every fact claim checked |
| `hallucinationsCaughtRate` | Of those, the share that became rumours, so nobody took them as known |
