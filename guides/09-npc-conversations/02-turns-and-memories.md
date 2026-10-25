# Turns, Gossip, Memories, and Overhearing

Covers: specs 157, 158, 160, 161, 162. Files: [minds/conversation/turns.ts](../../src/minds/conversation/turns.ts), [minds/prompts/turn.ts](../../src/minds/prompts/turn.ts), [minds/prompts/blocks/conversation.ts](../../src/minds/prompts/blocks/conversation.ts), [sim/conversation/gossip.ts](../../src/sim/conversation/gossip.ts), [sim/memory/conversations.ts](../../src/sim/memory/conversations.ts). Last updated: 2026-10-26.

## The turn prompt (spec 157)

A turn needs much less than a decision: nobody moves, so there is no plan, no world rules, and no list of places. `buildTurnPrompt` (`turn@2`; `@2` added the mystery's persona note, [11-mystery](../11-mystery/01-the-seed.md)) has:

- **System:** "You are Mara, a villager in a small village, talking with Tom at The Chapel. Stay in character. You know only what is written below… Only state things you know or remember. If unsure, say so." and the reply format.
- **User:** who they are, how they feel about the others, what they know (the known-facts block, secrets marked), up to **5 memories about the others**, what is **on their mind**, the **last 6 lines**, and "What do you say next?".

The memories come from `retrieveMemories` filtered to memories about the people in the conversation, scored by recency and importance only (no embedding call, to keep a turn cheap). Lines read `- Tom: "Morning."`, the villager's own as `- You: …`. The player's lines are only ever inserted through `quotePlayerText`; everyone else's are JSON strings, so no line can break out of its quotes.

The reply (`TurnReplySchema`) is `{ say (≤240), endConversation, thought (≤120) }`. The budget is 1,500 tokens; blocks drop lowest priority first (on your mind, then memories, known facts, feelings).

## Taking turns (spec 158)

`runConversationStep(world, brain, { cast })` is one round:

1. For each active conversation without the player whose next line is due (a game minute after the last), find the **next speaker**: the villager after the last speaker, in the order they joined (`nextSpeaker`).
2. Ask them all together, at `far` priority (`askTurn`).
3. Apply the answers one conversation at a time, in id order: the line is said (`applyLine` → `speakInConversation`), and their thought is kept as their last thought and a private `thought` event.
4. Check the new lines for claims (`runClaimChecks`), so listeners and overhearers learn valid facts and rumors are recorded.
5. Last, end the conversations that are done (chosen, 8 lines, or no reply). Ending waits until after step 4 so the memories can mention the claims.

The same answers always give the same world. In the spec's test, four scripted replies give exactly four `said` events, alternating Tom, Mara, Tom, Mara; a script that never ends stops at 8 lines.

## Something to talk about (spec 161)

When a villager joins a conversation, `pickGossip` picks up to **2** of their memories that are at least importance **5**, from the last **24 game hours**, about someone **not in the conversation**, and touching **nothing their secrets are about**. They appear in the turn prompt as:

```
## On your mind
- Elda argued with a stranger at the tavern.
You may bring these up if it fits, or not at all.
```

Nothing forces them to bring it up.

## One memory per conversation (spec 160)

A villager in a conversation does **not** remember each line. When it ends, `recordObservations` sees the `conversation_ended` event and gives each villager in it one `conversation` memory (`rememberConversation`), built in code:

```
You talked with Tom at The Chapel (1 line). Tom claimed: "Tom owes the miller money."
```

It says who, where, and how long, and lists up to two things the others **claimed** (from the claim checks). It never says whether a claim was true, a rumor, or a lie: a listener can't know that (spec 151). The counts per claim category are on the `conversation_ended` event, for transcripts and the harness. The memory starts at importance 4 until the model scores it.

The line that started the conversation came before it existed, so it is remembered like any speech ("Mara said to you: …").

## Overhearing (spec 162)

Everyone at the place hears every line: villagers perceive it as usual, and the claim check counts everyone there as a listener, so an **overhearer learns valid facts** too. For memory, someone nearby who is not in it gets **one** observation for the whole conversation, from the first line they hear:

```
Overheard Tom telling Mara: "Morning, Mara."
```

Later lines only add to that memory's sources and time (`rememberOverheard`, keyed by the memory's `conversationId`), and move it to the end of the stream, so a villager who remembered something else between two lines still has their memories in time order (the harness found this: [12-sim-harness](../12-sim-harness/00-overview.md#what-the-harness-found)).

## On the live world (phase 13)

`runConversationStepOn(ref, …)` is the same round for the game's worker: the lines are asked for from the world as it was, and each is said into the world as it is when the answers come back. A conversation that ended meanwhile (someone walked away, it went quiet) gets no line, because the round checks it is still `active` first. `runConversationStep` wraps it for the harness and tests ([the mind loop](../05-npc-decisions/05-the-mind-loop.md)).

Spec 330 adds optional `TurnOptions.maxTurns` for villager rounds. `applyLine` uses that cap when supplied; player replies and callers without it retain their existing limits. This changes scheduling, not the prompt contract.


## Known facts survive longer conversations

`turn@6` and `reply@7` retain the known-fact block before conversation history under a tight token budget. Only player replies add the explicit grounded-answer sentence. Player text remains quoted data. `guardSecretSpeech` also checks complete NPC turn/reply speech before publication; see the [mystery guide](../11-mystery/01-the-seed.md).
