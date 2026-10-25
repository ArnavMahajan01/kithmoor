# 337 — Player Input Filter

Spec: [337](../feature-specs/27-safety/337-input-filter.md)
Status: Done
Date: 2026-10-25
Branch: feature/27-safety

## What was done

The worker checks say/playerSay before queueing, and the harness checks spoken commands before applying them. Blocked lines do not enter events, conversations or prompts. Production UI preserves the exact safe refusal message while hiding arbitrary worker errors. No account enforcement, model call or journal-note filtering was added. Guide updated.

## Verified

Typecheck, lint and full suite pass: 285 files, 2,329 tests. The worker regression uses a valid conversation: a blocked line produces no reply call and appears in neither world nor prompts, while the next ordinary line does produce a reply. Production-message handling has its own check.
