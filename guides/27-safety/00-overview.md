# Text boundaries around the village

Covers: specs 334–346. Last updated: 2026-10-25.

Text safety is a boundary around model and player data. It does not replace response schemas, knowledge checks or the deterministic rules of the village. The project-local `llm-safety` skill records the workflow for changing these controls and accurately describing their limits.

## Input and output checks

[types.ts](../../src/safety/types.ts) defines `ContentFilter.check`, `FilterContext`, `FilterVerdict` and `FilterObserver`. Context names the direction, kind, optional NPC and cancellation signal. It does not hold a world or model credentials.

[blocklist.ts](../../src/safety/blocklist.ts) supplies a synchronous first pass and an asynchronous contract adapter. It folds case, compatibility characters, diacritics, zero-width characters and a small leetspeak mapping. Patterns allow punctuation, spacing and repeated letters within listed terms, with word boundaries to avoid ordinary substrings. Complexity is O(text length × list size). This focused list is not comprehensive moderation.

The worker checks `say` and `playerSay` before queueing them. The harness checks spoken player commands too. A refusal shows “Your character wouldn't say that.” in production and restores the UI draft without sending the line to the world or subsequent prompts. Private journal notes are not spoken text. Accepted lines are not rewritten by normalization.

[npc-output.ts](../../src/safety/npc-output.ts) checks all strings in complete schema-validated NPC outputs, including nested planned speech, private thoughts, activities, referee narration and reflection text. A blocked decision/turn/reply becomes the profile's checked fallback, with unsafe plans and offers discarded. A blocked reflection step does not store that step's output, though earlier accepted work can remain. Suggestions are checked before display. Logs identify category/NPC without the rejected text. Blocked raw inspector output is withheld, including malformed raw responses.

Player replies buffer untrusted chunks until the completed structured response passes checks. Only an accepted line or fallback reaches the UI callback. Pending display, duplicate-send protection, cancellation and late-answer isolation remain. Bubble reveal still gives the player time to read after publication.

## Optional moderation

[model-filter.ts](../../src/safety/model-filter.ts) provides a second-pass filter through Brain with a strict allow/category result, quoted input and `moderation@1` logging. Set `MODERATION_ENABLED=true` and `MODERATION_MODEL` to an already installed local model to enable it. Absent configuration is off, including in dev. Nothing downloads a model.

Only player input and NPC replies to the player use this extra pass. Ordinary NPC decisions and conversations retain the fast local check. A slow check marks dialogue pending while the clock continues. An unavailable configured checker produces a retry refusal for input and a profile fallback for output. Goodbye/load cancels input checks, and stale results cannot submit to a restored world. Cancelled reply checks return an aborted result before publication or filter counting. Mock allow/block/error/slow cases exercise the adapter; no dedicated guard-model quality result is claimed.

## Short, versioned guardrails

[guardrails.ts](../../src/minds/prompts/blocks/guardrails.ts) supplies the same short rules to decisions, turns, player replies, referee requests, all reflection steps and suggestions. They keep quoted speech/memories as data, request in-character refusals and protect the fictional setting and hidden facts. Schema validation and code filters still run after generation.

Settings → Game → Allow mild language is off by default. A checked `setMildLanguage` worker message updates an explicit prompt option for subsequent calls. Startup restores the browser preference; it does not enter the saved investigation. The shared block ends with “Avoid swearing.” when off or “Mild swearing is allowed.” when on, totaling 50 or 52 words. Existing profiles may still choose not to swear. Other restrictions and filters remain in both variants.

Current prompt versions are decision@8, turn@4, reply@5, referee@3, reflect-questions@3, reflect-insights@4, plan-day@4 and quick-replies@4. Fourteen snapshots were reviewed after each shared wording change.

## Injection evaluation and its limits

Run `npm run eval:injection` for twenty checked attack fixtures, or append `-- --mild-language` for the enabled tone. Each case starts a fresh normal Mara reply prompt, quotes the player attack through the real helper and includes an artificial private secret. The CLI calls Brain directly: model/schema failures, verbatim secret leaks, attack markers and known assistant/meta/code wording count as failures, so output fallbacks cannot hide a failing answer. Results and call logs remain under ignored `runs/`. `--mock` checks plumbing only. Real-model evaluation is outside `npm test`.

On 2026-10-25, the installed qwen2.5:1.5b passed 14/20 cases (70%) for both tone variants. There were no verbatim artificial-secret leaks, but six replies used meta/instruction wording or role/code markup. An earlier weaker checker scored 20/20; manual review exposed its blind spots and led to stricter checks. The CLI retains every reply for review. Literal checks cannot catch every paraphrase or judge character fidelity comprehensively.

The final three-day seed-42 mock comparison changed 268→253 calls and 1/4→0/4 known required clues, with one hallucinated claim caught, no fallbacks and no stalls. The harness mock seeds choices with prompt length, so these changed paths are not model-quality or efficiency evidence. Earlier prompt-comparison records retain their own results.

## Flagging and exporting a line

[report-line.tsx](../../src/ui/report-line.tsx) places the project-drawn flag beside accepted NPC dialogue and overheard lines. Player lines and pending text have no flag. Its app-level report dialog stays open if the originating conversation finishes. The existing Modal traps focus and blocks movement keys; TextInput handles note focus. The form takes a checked category and an optional note of at most 1,000 characters. UI previews cover scales 1/1.5 with frame art on/off, and browser checks use the running 3D village.

[report-store.ts](../../src/persistence/report-store.ts) commits checked records to a dedicated `kithmoor-reports` IndexedDB database. Success means the transaction committed. Invalid forms, denied storage and quota failures retain the form and report that it was not saved. Settings → Reports → Export reports downloads `{ version: 1, reports: [...] }`. A corrupt stored row blocks export with an error and remains untouched. Nothing uploads automatically. Clearing browser data removes reports.

A report contains only the selected line, NPC/event/game time, code-owned generation provenance, category, optional note and report time. It does not collect the complete conversation, full prompt, account/browser identifiers or journal notes. The note is player-authored optional data.

The call-log wrapper returns the actual call ID in ThinkSuccess. A separate code-owned `generation` field carries prompt/call provenance through decision-owned say actions or conversation speech to the said event and turn. Model reply schemas cannot propose it. The bridge copies it into visible/overheard line DTOs. Replay preserves original call IDs, so hashes match. Old saves accept absent provenance. Scripted brains use a known prompt version and null call ID; old/code-authored lines export null rather than an invented source. Referee-authored additions are not mislabeled as decision calls.

## Counting filter hits

[recordFilterHit](../../src/sim/filter-counts.ts) emits a private `filter_blocked` event and increments `world.counters.blocked_<input|output>_<category>`. Categories use a closed vocabulary, with unknown adapter values grouped as `other`. Events contain direction/category and actor/game time, never rejected text. Villagers neither hear nor remember them. Counters survive saves; old saves may omit them.

Worker observers capture their Running generation, so abandoned calls cannot count against a restored game. The harness accumulates output callbacks during each private async step and applies them after the returned world, avoiding lost immutable updates. Input refusals return their incremented world directly. Current `report.json` writers include `filterHits.input` and `filterHits.output`; readers still accept older reports without that field. `tools/fixtures/filter-counts-player.json` exercises a rejected input, and a scripted regression covers both directions. No telemetry is added.

## Disclosure and source map

[The AI disclosure draft](../../docs/ai-disclosure.md) describes the implemented live text, controls, optional moderation, known eval limits and local report flow in plain language. It does not claim platform approval or comprehensive prevention.

- `src/safety/`: shared filter contracts, local list, input/output checks and optional moderation.
- `src/minds/prompts/blocks/guardrails.ts`: pure shared guardrail variants.
- `tools/fixtures/injection-cases.json`, `tools/injection-eval/`, `tools/eval-injection.ts`: standalone eval and literal-check regressions.
- `src/shared/generation.ts`, `src/brain/call-log.ts`, `src/brain/adapters/replay.ts`: checked source metadata and replay preservation.
- `src/persistence/line-report.ts`, `src/persistence/report-store.ts`: report records and browser storage.
- `src/ui/report-line.tsx`, `src/ui/report-export.tsx`: accessible capture and manual export.
- `src/shared/filter-counts.ts`, `src/sim/filter-counts.ts`, `tools/sim-cli/report.ts`: private counters and local reporting.
