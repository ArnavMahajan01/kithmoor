# 247 — Bubble Queue

- Spec: [247-bubble-queue.md](../feature-specs/17-npc-rendering/247-bubble-queue.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/17-npc-rendering`

## What was done

`bubble-queue.ts`: one queue per conversation (its speakers alternate in order) and one per villager for other lines; speech replaces the thinking pill; pages advance by reading time; at most 3 lines wait behind the one showing.

2026-10-19 readability fix: a solo line and a conversation line for the same villager previously overwrote each other's display and both used reading time. The active line now finishes first; other queue heads wait without aging, then start oldest first with their full reading time. Regression tests cover a solo line followed by a conversation, and a conversation turn becoming ready while its speaker is already displaying a solo line.

## Verified

- ✅ Two NPCs talking stay readable: unit tests (alternation, paging, dropping the oldest waiting); in the browser Elda's and Tom's three-line exchange showed one bubble at a time, Elda's then Tom's, over the right heads.
- ✅ `npm run check` passes (236 test files, 2,077 tests at the end of the phase); `npm run typecheck`, `npm run lint` and `npm run build` pass (the existing chunk-size warning remains).

## Notes

While Mara's wide bubble was up her fish icon sat next to Elda's bubble; the icon now hides while a speech bubble shows (248).
