# 338 — NPC Output Filter

Spec: [338](../feature-specs/27-safety/338-output-filter.md)
Status: Done
Date: 2026-10-25
Branch: feature/27-safety

## What was done

Added complete-output checks for decisions, nested planned speech, turns, replies, referee narration, reflections and suggested replies. Profiles supply checked in-character fallbacks; rejected plans/offers are discarded. Blocked raw dev output is withheld. Player replies buffer untrusted chunks until final checks. A feed rejection signal restores a blocked draft and releases the send lock, fixing a UI recovery issue found while checking input safety. Guides and architecture updated.

## Verified

Typecheck, lint and final full suite pass: 286 files, 2,335 tests. Focused safety checks cover nested text, inspector redaction, buffered reply/offer rejection, reflection storage and narration. A live valid conversation blocked the test line, omitted it from speech events, then accepted Hello and received a normal response with zero page errors. Prompt builders and world schemas were not changed; profile fallbackLine is optional content metadata.
