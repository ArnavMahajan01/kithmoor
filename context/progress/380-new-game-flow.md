# 380 — New Game

Spec: [380](../feature-specs/31-game-flow/380-new-game-flow.md)
Status: Done
Date: 2026-10-26
Branch: feature/31-game-flow

## What was done

Added shared seed dialog from title and ending, cryptographic unsigned32-bit random seed, editing/reroll, cancellation and clear validation. Shared checked new-game options/beginNewGame install main-thread run configuration and start the fixed stolen-relic mystery; no simulation state mutation. Ending yields to the picker and returns on cancellation. Guides/story/scene/walkthrough and option/UI tests updated.

## Verified

Typecheck/lint/build and full329 files/2442 tests pass. Seed boundaries, no-start cancellation/invalid input, selected42 forwarding, same starting-world hash and different-seed RNG checked. Native mock-only browser shows generated seed, invalid1.5 creates0 sim workers, two seed42 starts produce identical RNG words4033074370/1052955323/3091851518/3034809382,0 browser errors. Seed dialog screenshot inspected for padding. No local model inference. Existing large-chunk warning only.
