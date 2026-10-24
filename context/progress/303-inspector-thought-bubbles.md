# 303 — Thought Bubbles in Inspector Mode

Spec: [303](../feature-specs/23-mind-inspector/303-inspector-thought-bubbles.md)
Status: Done
Date: 2026-10-24

## What was done

Visible NPC thought events create violet italic clouds pinned above their heads while the inspector is open. One per NPC, replaced on the next thought, lasting six real seconds. Toggle/hidden actors/world exit remove the pins. Existing speech queues are independent.

## Verified

Typecheck, lint and production build passed. Full suite: 267 files and 2,254 tests passed. New lifecycle test verifies gating, exact event text, removal on toggle, expiry and disposal. Render layer already clips offscreen pins.
