# 330 — Performance Preset

Spec: [330](../feature-specs/26-settings/330-performance-preset.md)
Status: Done
Date: 2026-10-25
Branch: feature/26-settings

## What was done

Added checked Low/Medium/High profiles for decision recall, minimum gaps, NPC conversation length and quick replies. Worker changes apply live without replacing world truth, and stale suggestions are discarded when disabled. The UI graphics port supplies full existing renderer presets at village entry, with explicit wording that heavy scene rendering changes apply next entry. Low is the local preference default; dev overrides remain. Updated scheduling, conversation, settings and architecture guides.

## Verified

Typecheck, lint, build and full suite pass: 281 files, 2,318 tests. Tests verify scheduling gaps, unchanged interruption timing, NPC turn caps, renderer mapping and worker acknowledgement. Browser Low-to-High persistence changed actual hardware scaling from 1.3333 to 1 on next entry, with zero page errors. Three-day mock baseline/after both have 302 calls, no fallbacks/stalls, and hash 0da69ff2bcb291; comparison metrics unchanged. Prompt builders and versions are unchanged; these controls select their existing variable inputs.
