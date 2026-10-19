# 234 — Interact Key

- Spec: [234-interact-key.md](../feature-specs/16-player-movement/234-interact-key.md)
- Status: ✅ Done
- Date: 2026-10-19

## What was done

E/Space emits a typed state event for the nearest enabled target within 1.5 m and a 60-degree half cone. It triggers once per press and respects focus/suspension. `PlayerInteraction` exposes registration, selection and listeners; positions are read live. Authored fixed-object points register only while snapshots show that object directly at the same location. Future NPC/object renderers can register their own positions without guessing them now. Events do not trigger simulation actions or UI.

## Verified

`npm run check` passes (228 files, 2,034 tests), and `npm run build` passes. Tests cover near/far/behind/disabled targets, changing positions, turn-away, event identity, listener removal, E/Space consumption, held-key repeats and text focus. Final phase verification also exercises a rendered target in a browser.
