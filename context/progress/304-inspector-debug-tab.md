# 304 — Inspector Debug Tab (Dev)

Spec: [304](../feature-specs/23-mind-inspector/304-inspector-debug-tab.md)
Status: Done
Date: 2026-10-24

## What was done

Development-only Debug tab displays the selected NPC's last decision prompt, raw output, latency, version and last ten claim results. Observes existing calls without changing the prompt or result. Inspector sections use keyboard-accessible tabs to fit large text. Production excludes capture and the Debug UI.

## Verified

Typecheck, lint and production build passed. Full suite: 2,255 tests passed. Targeted decision tests: 16 passed, including debug observation preserving the result. Production asset search found none of the Debug UI strings (Last decision call, Raw model output, Recent claim results).
