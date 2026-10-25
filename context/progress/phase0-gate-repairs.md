# Pre-full-cast gate repairs

Status: Code repairs verified; quality evaluations deferred by the author
Date: 2026-10-26
Branch: feature/phase0-gate-fixes

## Changes

- Things-only fact support now requires every object/place subject in the supporting sentence. The old vague relic-hiding line no longer teaches the well location. The nonfinal agent-valued-relic fact now lists only the relic as subject, matching its unchanged statement, rather than requiring an unstated chapel location.
- Player talk can interrupt a stationary wait/sleep. Travel, thinking and existing conversations remain protected. NPC-to-NPC eligibility stays unchanged. Existing conversation_started events record the transition.
- guardSecretSpeech checks deliberate will_lie assertions before decision/planned speech, referee additions/narration, NPC turns and buffered player reply publication. Matching assertions become profile deflections. An earned confession requires day3+, a direct relevant player question, two believed required clues outside that speaker's secrets and neutral-or-better trust. This permits a generated confession and never forces one. Lexical/paraphrase limits remain.
- turn@5→turn@6 and reply@6→reply@7 put known facts at priority97 ahead of conversation history95. Player replies add one explicit grounded-answer instruction. The single changed text snapshot was reviewed; the short NPC-turn snapshot remains identical apart from its request version.

## Evidence

Retained real-model seed1 from runs/batch-2026-10-16-819fa7 contains57 Elda/player conversations and270 Elda lines to the player while her required clue remained missing. This establishes that busy rejections alone were not the complete cause, not that the new prompt fixes quality.

Typecheck/lint/build pass. Full deterministic suite:315 files,2416 tests. Tests cover generic secret holders, ordinary denials, planned and streamed publication, earned/unearned thresholds, complete things-only support, stationary interruption and travel/thinking/conversation protection. Tight-budget prompt test retains the known fact and drops conversation history first. Guide walkthroughs execute the guard directly and label model-quality limits.

Fixed-seed mock comparison, seed42/3days:

| Metric | Before | After |
|---|---|---|
| Calls |288|288|
| Calls/day |96|96|
| Fallbacks/stalled days |0/0|0/0|
| Required clues |2/4|2/4|
| Hallucinated claims caught |100%|100%|
| Outcome |open|open|

Before runs/2026-10-25-42-0c4f30, hash015a1bb600b136. After runs/2026-10-25-42-348674, hash1c9c205f715053. The changed prompt provenance/content metadata explains that a new hash is expected. Replay runs/2026-10-25-42-5459f8 exactly reproduces1c9c205f715053. This is scripted mechanics evidence, not a model-quality gain.

## Author-directed evaluation deferral

The author said the RTX5090 server is not available now, prohibited running these model evaluations locally, and instructed completion of other work. The local baseline had already started; it was promptly stopped, retaining runs/2026-10-25-42-2380e6 at Day1 07:10 with9 calls. The owned Ollama server stopped, and no further local inference was run. This partial run is not a completed baseline or a comparison.

Both the phase0 and full-cast10-seed/30-day quality evaluations remain pending external GPU availability. The author's deferral permits phase30/31 implementation to continue. Existing quality targets and earlier misses remain recorded.

## Invariants

All ten remain preserved: pure deterministic sim; proposed/checked actions; validated model output; nonblocking calls; existing held-fact learning checks; seed-owned accusation truth; renderer/UI read-only boundaries; quoted player text; closed properties; data-defined content. No network or nondeterminism was added to sim.

## Local publication drafts

Article41, Twitter T114–T115 and Reddit R46 explain the retained evidence and pending quality checks. Social validation:41 articles,32 Instagram posts,138 Twitter blocks with max280 characters, all pass. No new images or unrelated video, no older posted drafts changed, and no uploads/pushes. Ignored socials and runs remain local.
