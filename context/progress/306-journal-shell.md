# 306 — Journal Shell

Spec: [306](../feature-specs/24-journal/306-journal-shell.md)
Status: Done
Date: 2026-10-24

## What was done

J opens a parchment modal with Clues, Rumors, People, Places, Notes and Accuse tabs. A checked getJournal query/client queue returns a detached copy of the player's journal only. Existing phase 22 heard-rumor navigation moved into this book, while new sections remain empty. Escape closes and focus returns.

## Verified

Typecheck, lint and production build passed. Full suite: 2,257 tests passed. New targeted shell and query checks: eight passed, including six accessible tabs, Escape, cloned journal data and no facts field. Browser preview at normal/large text and fallback frames: no page errors, J/Escape open and close.
