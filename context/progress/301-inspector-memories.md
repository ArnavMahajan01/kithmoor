# 301 — Top Memories

Spec: [301](../feature-specs/23-mind-inspector/301-inspector-memories.md)
Status: Done
Date: 2026-10-24

## What was done

An optional decision observation reports the actual recalled prompt memories after budget fitting. The worker retains up to eight per NPC outside world state. Inspector responses present these in prompt order with relative time, repeated-observation counts and accessible importance dots. No full memory browser or extra model calls.

## Verified

Typecheck, lint and build passed. Full suite: 2,252 tests passed. Additional targeted decision tests: 15 passed, including exact prompt inclusion and an oversized memory block correctly omitted from inspection. No prompt wording/version or simulation behavior changed.
