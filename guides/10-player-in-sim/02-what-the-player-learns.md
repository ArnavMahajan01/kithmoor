# What Villagers Remember, and What the Player Learns

Covers: specs 169–171. Files: [sim/memory/conversations.ts](../../src/sim/memory/conversations.ts), [sim/memory/store.ts](../../src/sim/memory/store.ts), [sim/knowledge/transfer.ts](../../src/sim/knowledge/transfer.ts), [sim/player/journal.ts](../../src/sim/player/journal.ts). Last updated: 2026-10-24.

## Villagers remember the player (spec 169)

A conversation with the player becomes one `conversation` memory for the villager, like any conversation ([09](../09-npc-conversations/02-turns-and-memories.md)), with two differences:

- it is at least **importance 6** (`CONVERSATION_CONFIG.playerMemoryMinImportance`), and stays there: `setModelImportance` never lets the model's score take it lower;
- it quotes up to **two** of the player's lines, each cut to 60 characters:

```
You talked with the newcomer at The Chapel (4 lines). The newcomer said: "Do you fish? I'm new here." and "Who looks after the chapel keys?"
```

The quotes are JSON strings, like every line of speech in a memory, so they read as something said. Because the memory is important and recent, it comes back the next day: in the test, Tom's decision prompt the following morning includes it under "What you remember".

## The player learns facts (spec 170)

The player was already an actor the knowledge map accepts. Now they are also a **listener**: `listenersAt` adds the player when they are at the place and not the speaker. So:

- a valid claim teaches the player the fact, with the speaker as the source. The player always holds it as **believed**: trust is a villager's feeling, and what to make of a fact is the player's own judgement;
- a rumor the player hears lists them in its `heardBy`;
- a lie told to the player is logged like any other, and is found out when the player learns the truth (no trust changes for the player).

## The journal (spec 171)

`WorldState.journal` is the player's automatic record:

```ts
{
  clues:  { factId, source, time }[],   // clue facts the player holds, in the order learned
  rumors: { rumorId, source, time }[],  // rumors the player heard, once each
  notes:  string[],                     // the player's own notes
}
```

- A clue is added by `learn` itself (`addClue`) when the player comes to hold a fact marked `clue`, however they learned it. Nothing else can add one, so **only a real fact can become a clue**.
- A rumor is added by `spreadRumor` (`addHeardRumor`) when the player is one of its listeners. A hallucinated claim the player hears goes here, never into clues. That is the spec's check.
- `addNote` keeps a player's note, trimmed and cut to 500 characters, limited to 50 notes (phase 24).

The checker makes sure every clue is a clue fact the player holds, and every rumor exists. There is no journal screen yet.

Phase 24 adds `journal.metPeople`, recording each villager once after a confirmed player conversation. The People tab can therefore remember a meeting after old conversation events are pruned.

`journal.visitedPlaces` includes the spawn and each subsequent player arrival, once per place. NPC travel never counts as a player visit.
