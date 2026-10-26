# 375 — Relic Seed v2

Spec: [375](../feature-specs/30-full-cast/375-relic-seed-v2.md)
Status: Done
Date: 2026-10-26
Branch: feature/30-full-cast

## What was done

Composed STOLEN_RELIC_FULL/FULL_MYSTERIES alongside the unchanged starter seed. Added lady/ghost distinction, lock repair/scratches, Hollis loan, draught sale, refused anonymous relic offer and Cass speculation. Private knowledge/persona notes and guarded facts use existing systems. Original Mara culprit/four required clues remain sufficient. Unlocking the reliquary witnesses scratches; Tom/Pip and Elda/Jory give alternate witnesses. No guaranteed barter mechanic: Lune exchange is a model-facing preference, with quality deferred. Guides/story/scene/walkthrough updated.

## Verified

Typecheck/lint and full322 files/2429 tests pass. Schema/reference/invariant and static solvability checks pass, including removal of either Tom or Jory witness. Actual key-use teaches the lock clue to a witness. All19 fact statements pass existing claim-support matching; initial negative loan wording clarified after regression test caught it. Player receives no initial private knowledge; Cass holds only false speculation. Three-day offline full-seed mock reaches Day4 06:00, hash149a2e349b36b7, /tmp/npc375-mock.json. No local real-model inference; reachability is not behavioral quality evidence.
