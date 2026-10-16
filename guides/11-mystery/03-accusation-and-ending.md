# The Accusation and the Ending

Covers: specs 181–183. Files: [sim/mystery/accusation.ts](../../src/sim/mystery/accusation.ts), [sim/player/commands.ts](../../src/sim/player/commands.ts), [sim/mystery/ending.ts](../../src/sim/mystery/ending.ts), [sim/memory/importance.ts](../../src/sim/memory/importance.ts), [sim/relationships.ts](../../src/sim/relationships.ts). Last updated: 2026-10-16.

## Judging it (spec 181)

The player's `accuse { npc, factIds }` command ([10-player-in-sim](../10-player-in-sim/01-commands-and-conversations.md)) is judged by code against the seed's solution (`judgeAccusation`):

| The player names | And holds | Result | Ends the run? |
|---|---|---|---|
| the culprit | every required fact | `solved` | yes, `outcome: "solved"` |
| the culprit | not all of them | `suspected` | no: the village hears about it, the game goes on |
| anyone else | anything | `wrong` | yes, `outcome: "wrong"` |

What counts is what the player **holds** (the knowledge map), not which facts they cite; the cited ids are kept on the event. `missingEvidence(world)` lists the required facts they still lack.

The result is recorded on the `accused` event (`result`). Once there is an outcome, accusing again is refused: `settled`, "The matter is already settled." Without a mystery, an accusation is only recorded, with no result.

## The village hears about it (spec 182)

- Everyone there remembers it at **importance 9** (the heuristic's one fixed score), whatever else applies. Being important and about someone else, it becomes a **gossip topic** in their next conversations ([09-npc-conversations](../09-npc-conversations/02-turns-and-memories.md)): "The newcomer accused Mara."
- A **wrong** accusation costs the player **4 of the accused's trust** (`falsely_accused`, [07-memory](../07-memory/04-relationships.md)).

## The end (spec 183)

`world.outcome` is null while the run goes on, then `solved`, `wrong` (a final accusation) or `abandoned` (`abandonMystery`, for giving up; it never overrides an outcome). Once it is set, `dueThinkers` returns nobody, so no more decisions are asked for.

`endingSummary(world, names)` builds the ending in plain text, from the world only:

```
The Stolen Relic: Solved.
The night before the newcomer arrives, the saint's relic vanishes from the chapel's locked reliquary. …
You accused Mara (solved).
The truth: it was Mara.
Clues:
  ✓ Mara took the relic from the chapel.
  ✓ The relic is hidden under the loose stone of the old well. (needed)
  · Mara believes the chapel means to sell the relic to pay its debts.
  …
Lies that came out:
  Mara lied to you: "Mara never touched the relic."
Where you stand:
  Elda: trust 0, affection 0
  …
```

Every clue fact is listed, most important first, ✓ if the player held it and · if not, with the needed ones marked. The lies are the ones found out. A test snapshots a solved and an abandoned run.
