# 245 — Thinking Bubble

- Spec: [245-thinking-bubble.md](../feature-specs/17-npc-rendering/245-thinking-bubble.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/17-npc-rendering`

## What was done

A villager waiting on a model call (the snapshot's `thinking`, or the sim client's thinking set) shows a small violet pill with three pulsing dots; reduced motion (the OS setting or `?motion=reduced`) stops the pulse.

## Verified

- ✅ The bubble appears during thinks: with the real `qwen2.5:1.5b` model in the browser the pill appeared while villagers waited on calls (screenshot), and `bubbles.test.ts` covers thinking → speech → thinking → nothing. (The spec says "mock-delayed thinks"; the real model's own latency was used instead.)
- ✅ `npm run check` passes (236 test files, 2,077 tests at the end of the phase); `npm run typecheck`, `npm run lint` and `npm run build` pass (the existing chunk-size warning remains).
