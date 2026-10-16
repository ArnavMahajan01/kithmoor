# 182 — NPC Reactions to Accusations

- **Spec:** [182-npc-accusation-reaction.md](../feature-specs/11-mystery/182-npc-accusation-reaction.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- The importance heuristic scores an `accused` event 9 for everyone who sees it, so it is a memory for everyone present and, being important and about another person, a gossip topic (`pickGossip`).
- A new relationship rule, `falsely_accused` (−4 trust), applied by the accused to the player when the accusation is wrong.

## Verified

- `accusation.test.ts`: everyone there remembers it at 9, nobody elsewhere; it is Elda's gossip with Tom; a wrong accusation costs 4 of the accused's trust, a right one nothing.
- `npm run check` passes.
