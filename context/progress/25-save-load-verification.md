# Phase 25 verification

Date: 2026-10-25
Status: Complete
Branch: feature/25-save-load

Specs 315–325 implement checked full-world saves, JSON serialization, committed IndexedDB writes, isolated worker loading, dawn autosaves, four-slot UI, migration dispatch, corrupt-save recovery and JSON file transfer. All individual progress records and the guide are updated.

Typecheck, lint and production build pass. Final implementation suite: 278 files, 2,302 tests. Guide story/walkthrough recheck: 101 tests pass. Boundary and invariant audit found no new violations: storage stays outside the sim, external saves receive whole-world validation, old model generations cannot mutate restored worlds, and UI reads snapshots. The sim purity search is clear; the apparent `any` hit is prose in an existing navmesh comment. The production Babylon bundle-size warning remains a phase-28 concern.

Real browser checks cover CRUD, queued commands at the save point, load rewind and actor synchronization, dawn autosave without pausing, viewport-constrained slot UI at 1×/1.5×, exact corrupt-byte export and confirmed deletion, valid export/import and rejection of future-version overwrite. Isolated verification databases were removed. Existing user saves were not modified.

Article 36, T104–T105/R41/I28 drafts and two new 60.37-second videos are in local ignored socials/25-save-load. Both exports are 30 fps H.264/yuv420p with AAC stereo, 1280×720 and 1080×1920. Beginning/middle/end template frames were inspected. Capture uses the running 3D game at normal speed with scripted villagers, isolated demo storage and a deliberately invalid imported file. All capture browser errors: zero. Raw footage, exported JSON and timing are retained. Social checks pass across 36 articles and 28 Instagram posts. No social images, uploads or pushes. Earlier exports and all existing branches are preserved.

Limits: exact renderer-owned player coordinates and unfinished model responses are not serialized. Load uses an authored point within the saved named location. Concurrent music verification is deferred to its scheduled audio implementation. Social drafts and project skills remain gitignored under repository policy.
