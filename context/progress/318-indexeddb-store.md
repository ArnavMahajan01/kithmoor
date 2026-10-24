# 318 — IndexedDB Store

Date: 2026-10-24
Status: Done
Branch: feature/25-save-load

Installed and checked idb 8.0.4 and fake-indexeddb 6.2.6 against their packaged docs/types. Added lazy main-thread SaveStore list/get/put/delete over database kithmoor-saves, version 1, store saves keyed by slot. Three manual slot names and auto are explicit. Reads remain unknown for later load validation. Writes await transaction completion, errors return Results, and connections close cleanly. No cloud storage.

Typecheck, lint and full suite pass: 274 files, 2,282 tests. fake-indexeddb covers CRUD, reopening a connection, replacement, independent slots, unavailable storage and a failed replacement retaining the old data. A real Brave-browser check on the dev origin wrote, listed, read, closed/reopened and deleted a save in isolated database kithmoor-verification-318, then deleted only that temporary database. The real browser returned the same saved value after reopening. Guide and story updated.

npm reported dependency-audit notices and blocked unrelated install scripts; no broad dependency updates or script approvals were performed. Runtime/build checks remain the verification for this scoped change.
