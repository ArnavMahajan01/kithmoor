# 242 — NPC Animations

- Spec: [242-npc-animations.md](../feature-specs/17-npc-rendering/242-npc-animations.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/17-npc-rendering`

## What was done

The animator from 230 gained poses and a time scale: `setPose` (`idle`, `talk`, `sit`, `fish`, `sleep`, falling back to `idle` when the model has no clip), cross-fades between any clips over 0.2 s, starts extra clips on demand and stops them faded out, and caps the walk clip at 3 times its rate. `VILLAGER_ANIMATIONS` names the villagers' clips (`talk` = `interact-right`, `sit`). `src/content/activities.ts` (`ACTIVITY_LOOKS`) maps activity words to a pose (and 248's icon); `activityLook` reads a label's words. Villagers play `walk` while moving, `talk` while a speech bubble is up, else their activity's pose.

## Verified

- ✅ Animations match what each villager does: animator tests (sit cross-fade, fishing falls back to idle, talk, walking wins, stops faded-out clips); in the browser a staged square showed walking villagers on `walk` (weight 1), Tom sleeping and Mara fishing on `idle` (no such clips), and talkers on `talk` while their bubble was up.
- ✅ `npm run check` passes (236 test files, 2,077 tests at the end of the phase); `npm run typecheck`, `npm run lint` and `npm run build` pass (the existing chunk-size warning remains).

## Notes

Activities like "having a drink" or "resting" play `sit` on bare ground (no seat yet).
