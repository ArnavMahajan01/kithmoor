# 162 — Overhearing

- **Spec:** [162-overhearing.md](../feature-specs/09-npc-conversations/162-overhearing.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- Everyone at the place hears each line: villagers perceive it, and the claim check counts every villager there as a listener (the player joins in spec 170).
- A villager near a conversation but not in it gets one "Overheard Tom telling Elda: …" observation per conversation (`rememberOverheard`); later lines only update its sources and time.

## Verified

- `turns.test.ts`: an overhearer learns a valid fact through fact transfer (spec check) and has an "Overheard Tom telling Mara" memory. `session.test.ts`: one overheard memory for the whole conversation, with all its lines as sources.
- `npm run check` passes.
