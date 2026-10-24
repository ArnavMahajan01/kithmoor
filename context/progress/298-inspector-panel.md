# 298 — Inspector Panel Shell

Spec: [298](../feature-specs/23-mind-inspector/298-inspector-panel.md)
Status: Done
Date: 2026-10-24

## What was done

Right-side framed panel, violet name/role header, M toggle, Escape/Close, scene mesh selection and keyboard-accessible villager selector. Roles pass through checked ready metadata. The world disposes its pointer observer on exit. No mind data in this shell.

## Verified

- Typecheck and lint passed; production build passed (existing large Babylon chunk warning).
- Full suite: 266 files, 2,249 tests passed with four workers and local test-server access.
- Targeted UI/guide tests: 100 passed.
- Browser preview at 1280×720, scales 1 and 1.5 and fallback frame mode: no browser errors. Screenshots inspected locally in /tmp. Preview badge moved below the panel after inspection.
- Boundaries: no simulation mutation or new model access; picking reads renderer actors only, UI receives ids through GameUiLink.

## Notes

Original branches/history unchanged. Social milestone media follows when the phase finishes. Preview uses the existing scripted worker fixture and village backdrop, not live model footage.
