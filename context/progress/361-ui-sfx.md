# 361 — UI Sound Effects

Spec: [361](../feature-specs/29-audio/361-ui-sfx.md)
Status: Done
Date: 2026-10-25
Branch: feature/29-audio

## What was done

Added a closed AudioCue port. Root control activations coalesce with resulting panel/modal transitions into one cue, including keyboard changes. Clue cues require an established journal baseline and an increase; load establishes a quiet baseline. Player pickups deduplicate event IDs in a bounded set. Game main predecodes five local clips after loading and retains them across world/title changes; early or unavailable effects are dropped. Cleanup cancels pending UI feedback and ignores late decode results.

## Verified

Typecheck/lint/build pass. Full suite:311 files,2407 tests. Native live-village browser:source counts0→1 journal open→2 close→3 speed click, all ended and zero browser errors. Regression tests cover coalescing, disabled controls, teardown, early/late decoding, clue/load baselines and duplicate/NPC pickups. Invariants preserved:only presentation/bridge ports changed; no model or simulation rules.
