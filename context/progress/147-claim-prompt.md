# 147 — Claim Extraction Prompt

- **Spec:** [147-claim-prompt.md](../feature-specs/08-knowledge/147-claim-prompt.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `src/minds/prompts/claims.ts`: `claims@1` (`buildClaimsPrompt`): what counts as a claim, speaker name, the line (JSON-quoted, or with the player-text guard for the player), candidate facts as `id: statement`. It never says which facts are true.
- `src/minds/claims/candidates.ts`: the keyword prefilter (`worthChecking`, `mentionedSubjects`: display names without a leading article, aliases, and the id name, as whole words) and `claimCandidates` (clues plus facts about subjects present or named, named first, at most 15).
- `src/minds/claims/extract.ts`: `extractClaims` (background priority) and `runClaimChecks` over every `said` event after the new `WorldState.claimsCheckedUpTo` cursor, one at a time in order. `runBackgroundWork` runs it first.

## Verified

- `extract.test.ts`: small talk never triggers a claim call (spec check); a matching line is asked once at background priority; an id not offered is retried once and then logged and skipped; a failed call is logged and not retried; lines are checked in order and only once. `candidates.test.ts`: the prefilter and candidate order and cap. `claims.test.ts` (prompts): snapshot, no truth values, player quoting.
- `npm run check` passes.

## Notes

- The model's `confidence` is validated but not used to filter claims yet.
- **Fixed 2026-10-14:** the prefilter only looked for names, so a villager talking about themselves ("I owe the miller money") or to the listener ("you took it") was skipped as small talk and never checked. Found while making the phase 09 video from real output: Elda did not learn Tom's debt by overhearing. Now "I" (and "me", "my", …) counts as naming the speaker and "you" as naming the one spoken to, when they are a subject of some fact (`SpeechParties` in `minds/claims/candidates.ts`). Small talk still costs no call. Test: `candidates.test.ts`.
