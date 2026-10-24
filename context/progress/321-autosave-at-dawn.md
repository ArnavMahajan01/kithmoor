# 321 — Autosave at Dawn

Date: 2026-10-24
Status: Done
Branch: feature/25-save-load

The first running tick crossing 06:00 serializes the world and posts a separate autosaved message. The main thread writes the single auto slot. A high-speed tick that skips the exact minute still saves once. The worker keeps playing; no model work or browser storage is awaited by its clock. Errors surface through the client and preserve the prior slot. Automatic responses never consume manual-save promises.

Initialization and loading do not overwrite an existing auto slot. The first new automatic save is the next crossed dawn. This resolves the otherwise destructive race when a title screen creates a worker in order to load its existing autosave. The author granted routine implementation decisions; no new approval is needed.

Typecheck, lint and full suite pass: 276 files, 2,297 tests. Clock crossing, once-only behavior, continued play, main-thread persistence and independent manual responses are covered. The full 3D browser fixture started at Day 2 05:58, crossed 06:00 and reached 06:02 with paused=false and auto present in its browser slot list, with no page errors. Only temporary database kithmoor-verification-321 was used and removed. The dev-only dawn fixture and its guide were added for repeatable upcoming video captures; final typecheck/lint pass after that fixture change. Guide, story and architecture updated.
