# 332 — Accessibility Settings

Spec: [332](../feature-specs/26-settings/332-accessibility-settings.md)
Status: Done
Date: 2026-10-25
Branch: feature/26-settings

## What was done

Added 90–140% text scale, reduced motion, high-contrast bubbles and extra reading spacing. Preferences bind to overlay signals and cross a plain UI/game port to the separate bubble DOM and live camera/environment/lighting callbacks. System and query reduced-motion preferences still win. Guide and architecture updated.

## Verified

Typecheck, lint, build and full suite pass: 282 files, 2,321 tests. DOM regression checks cover applying/removing bubble accessibility. Live browser at 140% confirms overlay scale, reduced-motion and spacing classes, all bubble preferences, and Settings/Journal bounds inside a 720p viewport. Zero page errors and inspected screenshot. No font replacement or medical claims.
