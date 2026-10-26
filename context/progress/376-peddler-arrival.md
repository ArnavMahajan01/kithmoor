# 376 — Peddler Arrival

Spec: [376](../feature-specs/30-full-cast/376-peddler-arrival.md)
Status: Done
Date: 2026-10-26
Branch: feature/30-full-cast

## What was done

Added optional npcId to arrive timeline events, reference/kind validation and generic staging on mystery application. Lune arrives at the market Day2 08:00 exactly once. Off-map actors cannot act/talk/give/think/witness/reflect/render and needs remain unchanged. Arrival activates the NPC, sets presentSince and advances speech cursor to exclude prior village events. Optional save fields preserve absent keys and old hashes. No named-villager simulation branch; no-mystery sandbox starts profiles at home normally. Architecture and full-cast/timeline/save guides, story/scene/walkthrough updated.

## Verified

Typecheck/lint and full324 files/2433 tests pass. Focused absence, needs, reflection, talk, witness, exact arrival, large-jump, one-time scene and generic-other-NPC checks pass. Bridge checks rendered9→10, save validation and hash preservation; pre-arrival observations/speech excluded. Three-day full-seed offline mock completes, hash092d7929ae045d, /tmp/npc376-mock.json. Initial exact-optional typing and unused destructured field lint issues corrected. Pure deterministic sim/typed events/boundaries preserved; no local inference.
