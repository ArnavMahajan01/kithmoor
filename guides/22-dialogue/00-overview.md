# Talking to villagers

Covers: specs 286–297. Last updated: 2026-10-25.

The player faces a villager within 1.5 metres and presses T. The highlighted world target supplies the physical range check. The simulation still checks location and whether the villager is free. Only a confirmed conversation opens the parchment panel. The player starts the exchange by typing or, after an NPC reply, choosing a suggested line.

## From a key press to a reply

[dialogue.tsx](../../src/ui/dialogue.tsx) supplies `dialogueAction`, `Dialogue`, and `OverheardLog`. The HUD routes Talk and Journal to it. The panel displays snapshot turns, puts player lines on the right and villagers on the left, and scrolls to the latest text. Its input counts up to 280 characters. Enter and Send issue `playerSay` with the current conversation id, preventing a stale panel from speaking into a new session. The panel blocks movement while open; Escape also works from the input.

[worker-host.ts](../../src/bridge/worker-host.ts) records the line through the existing `playerSay` simulation function, marks the reply pending, then starts model work beside the clock. Duplicate submissions while a reply or offer is pending are ignored. A pending reply does not expire just because accelerated game time crosses the conversation's idle limit. Walking away or an interruption still ends it. Goodbye cancels the outstanding reply, clears transient suggestions, and ends the session without a penalty. Late model output is discarded.

[dialogue-state.ts](../../src/bridge/dialogue-state.ts) builds the player-facing additions to the checked [render snapshot](../../src/bridge/render-snapshot.ts). It carries the session id, NPC id, turns, pending flag, partial spoken text, suggestions and offered item. It never includes the NPC's thought. Active history comes from the session; ended history is reconstructed from the ordinary speech events, because the simulation clears ended-session turns. The most recent session remains available long enough for the UI's three-second final-line delay.

## Streaming is display, not a committed action

The reply prompt is `reply@3` in [turn.ts](../../src/minds/prompts/turn.ts). It asks for `say` first. `thinkStream` in the [brain contract](../../src/brain/types.ts) is optional for older scripted/replay callers; configured queued brains expose it, and callers fall back to `think` when absent. The display callback passes through the existing queue, call logger and adapter, so a streaming reply has the same priority, timeout, cancellation, retry and final validation as other model work.

[chatCompletionStream](../../src/brain/openai-compatible-client.ts) reads server-sent events, buffering split UTF-8 and lines until a complete `data:` record exists. It requires the end marker and caps response/frame growth. [partialSay](../../src/brain/partial-say.ts) accepts only a leading JSON `say` string and withholds unfinished escapes. It cannot display `thought`, `offer`, or other JSON fields. A retry clears the provisional line. Only a complete, schema-validated reply goes through `applyLine`, claim checking and offer handling. On failure the provisional text disappears and the panel explains that the NPC could not reply.

Quick replies use [quick-replies.ts](../../src/minds/prompts/quick-replies.ts), `quick-replies@2`, at player priority. The prompt receives the recent conversation and the player's journal clues and rumors. It does not read NPC knowledge, memories or mystery facts outside the player's journal. The schema requires exactly three nonempty lines of at most 60 characters. A failed call leaves no chips. Results from an older turn cannot replace newer suggestions. Chips are ordinary keyboard-accessible buttons.

## Gifts and offers

Give opens a picker of held items. It rechecks the nearby target before sending the existing `give` command. A successful gift is listed as “Just received” in the next reply prompt, with an instruction to acknowledge it by name. Failed gifts are not described as received. A gift does not itself invent a player speech turn or start an additional reply.

For the graphical worker, [replyToPlayerOn](../../src/minds/conversation/player.ts) uses `deferOffers`. The offered name is resolved only against the NPC's inventory. A valid offer is recorded as `Conversation.pendingOffer`; ownership does not move yet. The existing headless harness retains its immediate-offer behavior unless it opts in, so old recorded runs remain usable.

[resolvePlayerOffer](../../src/sim/player/offers.ts) handles Accept/Decline. Accept invokes the ordinary give action, rechecking ownership, co-location and capacity. The brief busy period from speaking does not prevent accepting that spoken offer; a walk or other busy action still does. A failed transfer leaves the offer available to decline and reports the reason. An NPC's offer accompanying a final line keeps the session and panel open until resolved. Then the session ends and the three-second display delay starts. Goodbye also dismisses an offer. Ending a session removes its pending flags and releases the villager to think again.

## Overhearing and the minimal journal destination

The worker keeps the last 20 NPC speech events heard at the player's location, following player arrival events in order. The log starts collapsed. Later claim-check events can link a line to a rumor already in the player's journal. Clicking such a line opens the minimal Rumors modal, with source and statement clearly described as unverified. J opens the same list. The remaining journal tabs and investigation flow stay in phase 24.

## Try it and verify it

- `npm run dev`, then `/ui-preview.html?dialogue`: real overlay, client, worker host and sim with scripted replies, fixed nearby selection and the existing village backdrop. Send a line, give the rope, choose a chip, and accept or decline the final fishing-rod offer. This is explicitly a fixture, not model-driven gameplay.
- Add `&scale=1.5` or `&noart` to inspect the enlarged or fallback frame style. Scale-derived tokens now resolve on each `.ui-root`, fixing an inherited-variable issue exposed by this check.
- `node --import tsx tools/dialogue-smoke.ts [model]`: explicit local Ollama test, outside the unit suite. It prints progressive update counts, timings, the final reply, suggestions, tokens and call errors. The default is the installed development model `qwen2.5:1.5b`.
- Tests in [streaming.test.ts](../../src/brain/streaming.test.ts), [dialogue.test.ts](../../src/bridge/dialogue.test.ts), [offers.test.ts](../../src/sim/player/offers.test.ts) and [dialogue.test.tsx](../../src/ui/dialogue.test.tsx) cover split streams, private-field exclusion, cancellation, gifts, transfer validation, input, auto-close and rumor navigation.

Small-model suggestions can still be awkward. The previously deferred secret guard, busy-villager behavior and claim-support fixes are not resolved by this phase. Portraits remain placeholders. No streaming of decisions, thoughts or background calls was added.

## Live village capture

The author requested running villagers behind the dialogue footage. `/tools/live-demo/index.html?graphics=medium&panel=none` runs the full game with a real worker and explicitly scripted brains. Villagers walk to the well and speak to each other through ordinary conversation rules. The player then faces Tom within the real 1.5 m interaction range to talk, give a rope or accept a rod. The game keeps rendering and simulating around the panel. No fixed interaction target or screenshot background is used by this page. The earlier `/ui-preview.html?dialogue` remains a component fixture.

Safety spec 338 buffers raw model chunks until the complete reply passes schema and content checks. The UI then receives the accepted line or the profile fallback. This supersedes the earlier unfiltered partial-stream path. Cancellation and pending state remain, and suggestions are filtered before display.
