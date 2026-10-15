# 161 — Gossip Topic Selection

- **Spec:** [161-gossip-selection.md](../feature-specs/09-npc-conversations/161-gossip-selection.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `src/sim/conversation/gossip.ts`: `pickGossip` picks up to 2 memories, importance ≥ 5, from the last 24 game hours, about a person not in the conversation, touching none of the villager's secrets' subjects. Picked when a villager starts or joins a conversation and stored in `onYourMind`.
- `onYourMindBlock` adds "On your mind" to the turn prompt, with "You may bring these up if it fits, or not at all." 

## Verified

- `gossip.test.ts`: the pick and its order, old memories skipped, secrets skipped, stored on start. `turn.test.ts` snapshot shows the block (spec check).
- `npm run check` passes.

## Notes

- "Skip secrets" is applied by subject: any memory touching anyone or anything a secret is about is skipped. Conservative, since memories are not linked to facts.
