# 327 — Settings Modal

Spec: [327](../feature-specs/26-settings/327-settings-modal.md)
Status: Done
Date: 2026-10-25
Branch: feature/26-settings

## What was done

Added the ink settings modal with Model, Game, Audio and Accessibility tabs, accessible tab navigation and padded content. Pause menu replaces its own contents while retaining pause ownership. The title state exposes its settings entry through the UI port for phase 31. Guide and story updated.

## Verified

Typecheck, lint, build and full suite pass: 280 files, 2,308 tests. Component checks cover title opening, arrow navigation, Escape and key ownership. Live browser pause/settings/return flow had zero page errors. Dialog stays inside 720p at scales 1 and 1.5; inspected screenshot.
