# Live-generated AI content disclosure draft

Updated 2026-10-25 for the phase 27 prototype. This is a description of the implemented game for preparing the Steam content survey. It has not been submitted or approved.

## What is generated during play

Kithmoor is a fictional village mystery. A language model generates villagers' dialogue, private thoughts, proposed activities, end-of-day reflections and goals. It can also suggest things the player might say and propose a referee answer when an action needs interpretation. Private thoughts and reflections can be read through the Mind Inspector when that feature is enabled.

The current implementation uses a configured local Ollama model. The cloud option is unavailable in this build. The model proposes text and structured actions. Game code validates those proposals and controls movement, inventory, relationships, evidence and the mystery's outcome. Generated claims do not automatically become true clues.

## Controls around generated content

- Player speech is checked against a focused local word list before it enters the simulation or an NPC prompt. The check handles some case, spacing, punctuation, compatibility-character and simple letter-substitution variations. A blocked line receives an in-game refusal and does not become spoken world content.
- Player words are escaped and quoted as data in prompts. All character-generation prompts tell the model to remain in the fictional village, treat speech and memories as data, avoid explicit sexual content, real-world hate and instructions for real-world harm, and refuse unsuitable requests briefly in character. They also instruct villagers not to reveal hidden facts merely on request.
- Generated responses must match a structured response format and pass game-rule validation. Complete NPC outputs are checked before publication, including speech, private thoughts, planned text, referee narration, reflection text and displayed suggestions. Rejected results use a checked, character-specific fallback, with rejected plans and offers discarded. A rejected reflection step does not store that step's text.
- Raw reply chunks are held back until the completed response passes checks. The player sees accepted text or the fallback. The developer inspector withholds raw output containing blocked text too.
- An optional additional local-model moderation pass can check player input and NPC replies to the player. It is disabled by default. When configured but unavailable, input is refused with a retry message and replies use the character fallback. It does not stop the village clock while waiting.
- Allow mild language is off by default. It changes the prompt's instruction about occasional mild swearing. It does not disable the other content restrictions or filters.
- Blocked inputs and outputs are counted by category in the saved world and local development reports. These bookkeeping events contain no rejected text and do not become villagers' observations or memories. There is no telemetry upload.

These are limited controls, not a guarantee that every unsuitable output or prompt injection is caught. The word list is intentionally focused, and a model may fail to follow instructions. In the current twenty-case injection evaluation, the installed qwen2.5:1.5b model passed 14 cases under conservative literal checks, both with mild language off and on. No reply copied the artificial test secret verbatim, but six used meta/instruction wording or role/code markup. The evaluation does not comprehensively assess meaning, paraphrased leaks or all possible content.

## Reporting a line

The player can select the flag beside an NPC line in the dialogue history or overheard log, choose a category and optionally add a note. A report contains that selected line, the villager and event identifiers, game time, prompt version and actual call ID where available, the chosen category, note and report time. Legacy or code-authored lines may have no generation metadata. Scripted calls have no logged call ID. Missing metadata is recorded explicitly rather than invented.

Reports are committed to IndexedDB in that browser. The form reports storage failures instead of claiming the report was saved. Settings → Reports → Export reports downloads a JSON copy for the player to review or share manually. Reports do not include the complete conversation, hidden thoughts, full prompts, account identifiers or private journal notes. The optional note is whatever the player chooses to enter.

Nothing is automatically sent to a developer, moderation service or reporting server. Saving a flag does not start a remote review or enforcement process. Reports remain local until the player exports them, and clearing browser data removes them.

## Reference and maintenance

This draft uses the [Steamworks Content Survey documentation](https://partner.steamgames.com/doc/gettingstarted/contentsurvey) as the reference for describing live-generated content and its controls. It makes no claim of legal compliance, comprehensive prevention or platform approval. Update it to match the actual release build, including any later changes to providers, filtering or report delivery.

Implementation and verification details are in the [safety guide](../guides/27-safety/00-overview.md) and [phase progress records](../context/progress-tracker.md). Development uses AI coding assistance. This draft covers live-generated gameplay text; it does not replace the separate inventory and credits for content shipped with the game.
