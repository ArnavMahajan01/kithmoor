# 313 — Accuse Screen

Spec: [313](../feature-specs/24-journal/313-accuse-screen.md)
Status: Done
Date: 2026-10-24

## What was done

Choose a villager, check supporting verified clues, review the case and confirm. The single modal switches to confirmation content, warns final outcomes end the run and suspected stays open, and focuses the safe cancel action. Cancelling preserves the selected case. The existing accuse command and code judgement are used unchanged. Query returns the last public accusation result, without leaking required seed facts.

## Verified

Typecheck, lint and production build pass. Full suite: 2,268 tests passed. Six targeted bridge/UI tests include no send before confirmation, preserved selections, exact command payload, and a suspected result leaving the mystery open. No model call or free-text argument added.
