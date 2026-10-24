# 324 — Corrupt Save Handling

Date: 2026-10-25
Status: Done
Branch: feature/25-save-load

Invalid slots show “This save can't be loaded” and keep Load disabled. Export original downloads the stored text unchanged, even when invalid, and delete uses an explicit confirmation in the same modal. Cancel keeps the slot. Confirm removes only the chosen slot and refreshes metadata. Reading/exporting never repair or overwrite a save.

Typecheck, lint and full suite pass: 278 files, 2,301 tests. One unrelated clipboard-test worker reported a teardown timeout after its assertions passed; an isolated recheck was run. The real browser exported the exact tampered bytes, cancelled deletion, then confirmed deletion, and kept another valid slot loadable, with no page errors. Only isolated kithmoor-verification-324 data was used and removed. Guide updated. Existing user saves and videos remain unchanged.
