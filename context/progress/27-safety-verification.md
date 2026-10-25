# Phase 27 verification

Date: 2026-10-25
Status: Complete
Branch: feature/27-safety

Specs 334–346 implement the local safety skill, typed filter boundaries, normalized local checks before input submission and complete NPC output publication, optional local-model moderation, short shared guardrails, a standalone injection eval, local report capture/storage/export, private per-category counters, a mild-language preference and a plain disclosure draft. Every spec has a progress record. The guide/story, visual panel, seven-step walkthrough and actual type examples are updated.

Final implementation checks pass: typecheck, lint, production build and 294 test files / 2,353 tests. The final audit added a cancellation regression: a cancelled reply/moderation result returns aborted before publication or counting. Earlier full-suite results and follow-up guide checks are retained in individual records. Existing large Babylon chunk warnings remain unchanged.

## Behavior and browser evidence

- Rejected player input never becomes spoken world content or subsequent prompt context; the UI restores the draft and recovers for the next ordinary line.
- Complete nested model output, thoughts, plans, reflection text, referee narration and suggestions are checked before use. Unsafe plans/offers are discarded, profile fallbacks are checked and unsafe raw inspector text is withheld. Reply publication deliberately buffers raw chunks.
- Optional moderation is off by default and uses an installed model when configured. Mock allow/block/failure/slow tests verify closed failure, cancellation and continued clock ticking. No dedicated guard-model quality claim is made.
- Report capture opens from dialogue and overheard NPC lines, blocks movement keys and survives its originating conversation closing. Preview at scales 1/1.5 with art on/off and actual live-village checks have no page errors.
- Browser reload preserves a committed report. Settings exports the expected versioned JSON, selected line, category/note/times and provenance. Denied/quota/invalid/corrupt storage regressions do not claim success or silently alter stored bytes.
- Logged speech carries actual call IDs through actions/events/turns/DTOs. Scripted calls have null IDs; legacy/code-authored lines may have null provenance. Replay preserves IDs, and old v1 save fixtures still pass.
- Mild language is off by default, persists/reloads, can be disabled and reaches subsequent worker prompts. Both variants remain under sixty words, without disabling other filters.

## Model and replay measurements

The initial weaker injection checker scored 20/20, but manual review found meta/instruction/code replies. Tightened literal checks score qwen2.5:1.5b at 14/20 (70%), both before/after the tone change and with mild language enabled. No artificial-secret verbatim leaks were seen; six character/meta failures remain. This is a limited twenty-case evaluation, not comprehensive safety evidence. Full replies/call logs are retained under ignored runs. The real eval remains outside npm test. Temporary Ollama servers stopped after their commands.

Final prompt comparison: before runs/2026-10-25-42-27fc47 has 268 calls/hash1578108829b8eb; after -8c3a31 has 253 calls/hash051586670cde68. Both have no fallbacks or stalls. Known required clues change 1/4→0/4 and one mock hallucinated claim is caught after. The mock seeds decisions with prompt length, so changed paths are not quality/efficiency evidence. Detailed earlier comparisons remain in 340/343/345.

The provenance run -1f03b4 and replay -469799 match hash1578108829b8eb. The blocked-input fixture run -7650b2 writes filterHits.input.explicit=1; replay -cfc515 matches hash181421bc3270b7. Counter tests also cover output categories and ensure bookkeeping does not create villager memories.

## Architecture audit

| Invariant | Result | Evidence |
|---|---|---|
| Pure deterministic sim | Pass | No I/O/clocks added; typed provenance/counter data; exact replay hashes above. |
| Model proposes, code validates | Pass | Existing schemas/action rules remain; content checks discard unsafe proposals. |
| Validated model responses | Pass | Strict existing reply schemas and moderation verdict schema. |
| Clock independent of model | Pass | Background pending moderation and slow-check worker regression. |
| Claims remain checked | Pass | Existing claim flow retained; mock hallucination caught. |
| Mystery judged by seed facts | Pass | Accusation rules unchanged. |
| UI does not own game truth | Pass | Checked bridge preferences; reports are browser-local persistence. |
| Player text stays quoted data | Pass | Shared quoting helper and normal injection-prompt builder regression. |
| Closed properties | Pass | No vocabulary expansion or model authority added. |
| Content remains data | Pass | Profile fallbackLine data; no new NPC-specific sim branches. |

## Media and Git

Article 38, T108–T109/R43/I30 and two 82.40-second videos are local ignored drafts. The clip shows scripted villagers talking in the running 3D village, then input refusal, dialogue/overheard flags, local storage/export and tone preference, with normal speed and readable holds. The real-model injection result is separate and labelled accordingly. Exported example JSON, raw recording, timing and world events are retained.

Landscape 1280×720 and portrait 1080×1920 both verify 30 fps H.264/yuv420p with AAC stereo. Beginning/middle/end frames of both final files were inspected. Social checks pass for 38 articles, 30 Instagram posts and all post numbering/links. No social image generation, uploads or pushes. Earlier files, videos and branches remain preserved. Only phase 27 and its supporting changes are included in this phase's local checkpoint; later untracked specs/reference material remain untouched.
