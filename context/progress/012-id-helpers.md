# 012 — Stable ID Helpers

- **Spec:** [012-id-helpers.md](../feature-specs/00-project-setup/012-id-helpers.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- `src/shared/ids.ts`: branded template-literal types `NpcId`, `ObjectId`, `LocationId`, `FactId`, `MemoryId`, `EventId`, `ConversationId`.
- Constructors (`npcId`, …) throw `TypeError` on a wrong prefix or bad name (lowercase letters, digits, `_`, `-`).
- `isId` guard; pure `nextId(prefix, counters)` → `{ id, counters }` (`mem:1`, `mem:2`, …).

## Verified

- `ids.test.ts`, including `@ts-expect-error` checks that an `ObjectId` or plain string isn't accepted as an `NpcId`.
