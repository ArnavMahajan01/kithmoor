# 241 — NPC Movement Sync

- Spec: [241-npc-move-sync.md](../feature-specs/17-npc-rendering/241-npc-move-sync.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/17-npc-rendering`

## What was done

`src/game/actors/game-clock.ts`: the render-side game clock, from each snapshot's time, `speed` and `paused`. `src/game/actors/npc-move-sync.ts`: a `moved` event becomes a walk from where the model stands to the villager's spot at the destination, timed from the event's time to time + minutes; each frame the model is at the matching fraction of the path, on the navmesh's height, turning to face the way it walks. `arrived`, or a snapshot that says the walk is over, puts a walking villager on the spot; a snapshot walk with no event starts from where the model is; a snapshot placing a villager elsewhere steps them there. The world state passes snapshots, events and the thinking set to `createVillagers`.

## Verified

- ✅ Villagers arrive close to when the sim says: `villagers.test.ts` with the real worker (Tom scripted to walk, since the offline mock brain keeps villagers home): when the render clock reached the walk's end the model stood within 0.5 m of its square anchor, closing in every step, and `arrived` came next. Unit tests: halfway in time is halfway along; at 9.9 of 10 minutes 0.2 m short; snap on early `arrived`; snapshot-started walks. Browser, real model at 5× speed: when `arrived` landed the models were 0.11–1.16 m from their spots (under a game minute).
- ✅ `npm run check` passes (236 test files, 2,077 tests at the end of the phase); `npm run typecheck`, `npm run lint` and `npm run build` pass (the existing chunk-size warning remains).
- Browser checks: headless Brave on Apple M4 Pro Metal (ANGLE Metal), `npm run dev` with `VITE_BRAIN_PROVIDER=ollama` and `qwen2.5:1.5b`, driven over the DevTools protocol with a temporary dev-only `window` hook that was removed afterwards. Screenshots inspected.

## Notes

With the browser's default `mock` brain villagers stay home doing their routine (hidden indoors), so nobody walks; seeing them move needs the Ollama build. At the default speed (1 game minute a second) sim walks of 5–20 minutes over 20–50 m make villagers walk fast; the walk clip is capped at 3 times its rate.
