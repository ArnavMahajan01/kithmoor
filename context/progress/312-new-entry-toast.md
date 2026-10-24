# 312 — New Entry Notifications

Spec: [312](../feature-specs/24-journal/312-new-entry-toast.md)
Status: Done
Date: 2026-10-24

## What was done

Player-facing snapshot journal counts drive New clue/New rumor toasts after a first-snapshot baseline. J shows a star marker until opened. Repeated snapshots do not repeat notifications, and entries arriving while the book is open stay read. No sound added.

## Verified

Typecheck, lint and build pass. Full suite: 2,267 tests passed. Additional bridge/feed checks: 14 passed, covering actual learned-clue counts, baseline suppression, deduplication and unread clearing.
