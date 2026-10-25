# 342 — Report This Line

Spec: [342](../feature-specs/27-safety/342-report-line-button.md)
Status: Done
Date: 2026-10-25
Branch: feature/27-safety

## What was done

Added original flag vectors through the existing two-tone icon pipeline. Dialogue and overheard NPC lines select a checked line into an app-level report modal; player/pending lines have no flag. Reports capture category, optional 1000-character note and time locally for this session. Focus trap and text-field handling block movement correctly. Added UI preview, guide scene, walkthrough and actual report type sample.

## Verified

Typecheck/lint/build pass. Full suite: 289 files passed with only a guide graph reference failure; corrected that reference, then all 99 guide/sample regressions passed. Local report capture regression passes. Real browser over running 3D village: zero page errors, save successful, bounds at scale 1 x360/y131/w560/h458 and 1.5 x220/y24/w840/h672. Preview reviewed at both scales with art on/off. Invariant audit: sim untouched/pure, no model or network access from UI, checked report data, no direct game-truth mutation. Existing chunk warning only.
