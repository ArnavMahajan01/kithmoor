# 205 — Inspector Query

- **Spec:** [205-inspector-query.md](../feature-specs/13-worker-bridge/205-inspector-query.md)
- **Status:** ✅ Done
- **Date:** 2026-10-17

## What was done

- `inspectNpc { npcId }` → `npcMind { npcId, mind }` in the protocol; `mind` is null for someone who isn't there.
- `src/bridge/npc-mind.ts`: `NpcMindSchema` and `inspectNpc(world, npcId)`: `thought` (last thought), `intent`, `goals`, `topMemories` (the `TOP_MEMORIES` = 5 most important, newest first among equals: text, kind, importance, time), `opinionOfPlayer`, `relationships` (trust, affection and note for each person, by id). Built on request, never part of a snapshot. The client's `inspectNpc` returns it as a promise.

## Verified

- Query returns in tests: `npc-mind.test.ts` (shape, unknown villager → null, ordering and the limit of 5), `worker-host.test.ts` (`npcMind` for Mara with her goals, null for nobody), `sim-client.test.ts` (the promise resolves through the client).
- `npm run typecheck`, `npm run lint`, `npm run build` pass.
