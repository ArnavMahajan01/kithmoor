# 054 — Rejection Reasons

- **Spec:** [054-rejection-type.md](../feature-specs/03-actions/054-rejection-type.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/actions/rejection.ts`: `Rejection { code, message }` with a closed list of codes, `REJECTION_CODES`.
- The spec's seven: `not_here`, `not_holding`, `too_heavy`, `unreachable`, `not_present`, `hands_full`, `nothing_happens`. Added because walking and busy actors need them: `unknown_place`, `already_there`, `busy`.
- `REJECTION_MESSAGES` has exactly one message builder per code, typed so that a missing one is a compile error. `reject(code, details)` builds a rejection; the details type depends on the code (e.g. `not_here` needs `{ thing }`).
- Messages are plain English from the actor's side, e.g. "The relic isn't here." and "You are already at The Chapel.". `objectPhrase("Saint's Relic")` gives "the saint's relic" for the middle of a sentence. No model is involved.

## Verified

- `rejection.test.ts`: every code has a message builder (the key lists match, also at the type level) and produces a capitalised sentence ending in a full stop with no raw ids.
- Exact wording checked for each code; giving a code the wrong details is a compile error.
- `npm run check` passes.

## Notes

- `code` is a union of the listed codes rather than a plain `string`, so a typo in a code fails to compile.
