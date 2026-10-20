# 246 — Speech Bubble

- Spec: [246-speech-bubble.md](../feature-specs/17-npc-rendering/246-speech-bubble.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/17-npc-rendering`

## What was done

`said` events from villagers within 15 m of the player show a white speech bubble with ink text and a tail. `speech-text.ts`: `wrapLines` (28 characters, long words cut), `paginate` (3 lines a page), `pageSeconds` (3 s + 1 s per 10 characters, 5–12 s; increased from 2–7 s after the readability report on 2026-10-19).

## Verified

- ✅ Long lines paginate: unit tests; in the browser a 140-character line showed "1/2" then "2/2", and a real model line ("Good morning, everyone! Did I say that before?") wrapped at 28 characters over Tom as he walked.
- ✅ `npm run check` passes (236 test files, 2,077 tests at the end of the phase); `npm run typecheck`, `npm run lint` and `npm run build` pass (the existing chunk-size warning remains).
