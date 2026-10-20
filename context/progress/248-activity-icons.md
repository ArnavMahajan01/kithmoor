# 248 — Activity Icons

- Spec: [248-activity-icons.md](../feature-specs/17-npc-rendering/248-activity-icons.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/17-npc-rendering`

## What was done

`ACTIVITY_LOOKS` in `src/content/activities.ts` maps activity words to icons; unknown → none. `activity-icons.ts` draws our own SVGs (sleep Z, fish, drink, bread, candle, hammer) in one stroke style; they show beside the head while the villager stands, not while walking or during speech.

## Verified

- ✅ A sleeping villager shows a z icon: in the browser Tom staged sleeping on the square showed the Z icon (and Mara the fish); unit tests check the lookup and that every content icon is drawn.
- ✅ `npm run check` passes (236 test files, 2,077 tests at the end of the phase); `npm run typecheck`, `npm run lint` and `npm run build` pass (the existing chunk-size warning remains).

## Notes

Villagers sleep at home, which is indoors, so the Z usually isn't seen; it shows for anyone sleeping outdoors.
