# 333 — Key Remapping

Spec: [333](../feature-specs/26-settings/333-key-remapping.md)
Status: Done
Date: 2026-10-25
Branch: feature/26-settings

## What was done

Added a validated primary binding map, conflict/reserved/alternate-key checks, modal key capture and default reset. Movement, interact, HUD shortcuts/labels and inspector read the same map live. Escape remains cancellation and arrows/Space remain documented alternatives. Existing preferences default the new map. Updated controls, settings and architecture guides. No gamepad changes.

## Verified

Typecheck, lint, build and full suite pass: 284 files, 2,324 tests. Regression tests cover conflicts, capture/reset and live movement/interact remapping. Real browser rejected a used key, moved the player with Z, opened Journal with Y and Inspector with N, and preserved F for interact in the checked map. Position changed from [-4.60,0.13,1.40] to [-4.40,0.10,3.21], with zero page errors.
