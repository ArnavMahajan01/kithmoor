# 121 — Memory Record Type

- **Spec:** [121-memory-record.md](../feature-specs/07-memory/121-memory-record.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `src/sim/memory/types.ts`: `MemoryRecordSchema` and `MemoryRecord` (`id`, `npcId`, `time`, `kind`, `text`, `importance`, `subjects`, `sourceEventIds`), `MEMORY_KINDS` (`observation`, `conversation`, `reflection`, `rejection`), `ImportanceSchema` (whole number 1–10), `MEMORY_TEXT_MAX_CHARS` (300), and `NewMemory` (a record before it has an id).
- Two optional fields added by later specs: `count` (124, merged repeats, at least 2) and `scoredBy: "model"` (126).

## Verified

- `types.test.ts` (4 tests): a valid record parses; importance 0, 11, -1 and 2.5 are rejected and 1 and 10 accepted (spec check); bad kinds, ids, blank or overlong text and extra keys are rejected; `count` must be at least 2.
- `npm run check` passes.

## Notes

- Importance is a whole number. The spec says "number (1–10)"; both the heuristic and the model give whole numbers, and whole numbers keep scores comparable.
