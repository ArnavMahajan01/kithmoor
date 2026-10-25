# 340 — Guardrail Prompt Block

Spec: [340](../feature-specs/27-safety/340-guardrail-prompt-block.md)
Status: Done
Date: 2026-10-25
Branch: feature/27-safety

## What was done

Added the 48-word shared guardrail to decisions, turns, replies, referee, reflection and suggestions. Versions: decision@7, turn@3, reply@4, referee@2, reflect-questions@2, reflect-insights@3, plan-day@3 and quick-replies@3. Fourteen snapshot changes contain only the shared prefix. Existing quoted-input regressions ran before editing; the dedicated CLI is next in 341.

## Verified

Typecheck and lint passed; full suite: 288 files, 2340 tests. Seed-42 three-day mock baseline runs/2026-10-24-42-e74e57: 302 calls, hash 0da69ff2bcb291. After runs/2026-10-24-42-1cdca5: 268 calls, hash 0a0c3db5be505b. Both zero fallbacks, stalls and detected hallucinations. Mock RNG includes prompt length (tools/sim-cli/mock-brain.ts), explaining changed paths; this is not model quality or efficiency evidence.
