# Building the Prompt

Covers: specs 094, 095, 096, 097, 098, 099, 108, and the night line from 109. Files: [prompts/helpers.ts](../../src/minds/prompts/helpers.ts), [prompts/blocks/persona.ts](../../src/minds/prompts/blocks/persona.ts), [world-rules.ts](../../src/minds/prompts/blocks/world-rules.ts), [perception.ts](../../src/minds/prompts/blocks/perception.ts), [goals.ts](../../src/minds/prompts/blocks/goals.ts), [prompts/decision.ts](../../src/minds/prompts/decision.ts); in the sim [routine.ts](../../src/sim/routine.ts). Tests beside each, with snapshots in `__snapshots__/` folders. Last updated: 2026-10-25.

## What it is

The text a villager's mind reads. Every part is a **pure function**: the same inputs always give the same text, and nothing here calls a model. The prompt is built from small **blocks**, each a titled section, so each can be tested, read, and dropped on its own.

## The helpers

- `block(title, lines)` makes `## Title` followed by the lines. Blank lines are dropped, and a block with no lines is an empty string, so a builder can skip it. `joinBlocks` joins the non-empty ones with a blank line between.
- `quotePlayerText(text)` is how anything the **player typed** will go into a prompt (invariant 8: player text is data, never instructions). The text becomes one JSON string between `<player_text>` and `</player_text>`, with every `<` and `>` inside it written as `<` and `>`. So the text can never contain the closing delimiter, a new line, or a quote that ends the string early: there is no way out of the quote. Text is cut to 500 characters first. (Villagers also see speech through `renderPerception`, which already quotes speech as a JSON string on one line.)

## The blocks

| Block | Says | Notes |
|---|---|---|
| **Persona** (`personaBlock`) | Name, age, role, traits, how they speak, a short backstory, and how they feel right now in words ("calm", "rested", "not hungry") | Under 120 words for each starter villager (a test checks). The backstory is cut at a sentence boundary (280 characters). Energy and hunger become words: rested / a little tired / tired / exhausted; not hungry / a little hungry / hungry / starving. No secrets |
| **World rules** (`worldRulesBlock`) | What a body can do (walk, pick up, put down, give, say, use, wait), that **anything may be intended while the plan is how the body does it**, and the names of the places | Under 120 words. Physics, not a menu, and no examples of particular decisions, because examples bias a small model |
| **Perception** (`perceptionBlock`) | The time, place, `People here`, `Things here`, what they carry, and what they heard | The text comes from the sim's `renderPerception`, which always prints the people and things lines ("nobody", "nothing notable"). At night, a villager with energy below 40 also gets **"It is late; you are tired."** (spec 109), so sleeping is something they notice, not something code forces |
| **Goals** (`goalsBlock`) | The goals as a list, or **"No particular plans."**, plus the current **habit** | The habit reads "Your habit at this time of day (not an order): usually fishing by now." |

### Routine hints (spec 108)

A villager's profile can list habits: `{ from: "dawn", hint: "usually fishing by now", activity: "fishing" }`. `currentRoutine(profile, phase)` picks the entry whose part of the day most recently began (before a villager's first habit of the day, the last one still applies, because the night carries over). The hint is normally shown as a habit that a villager can ignore. Phase 28 also permits a code-chosen routine wait for distant unpinned NPCs when the far queue is backed up. The `activity` is used by the fallback ([deciding and applying](04-deciding-and-applying.md)). The three starter villagers have habits for dawn, midday, evening, and night.

## The decision prompt (spec 099)

`buildDecisionPrompt(context)` returns `{ system, messages, tokens, dropped }`. Its version is `PROMPT_VERSION = "decision@9"` (`@2` added recalled memories, `@3` feelings about the people here, see [07-memory](../07-memory/02-recall.md); `@4` what the villager knows and the grounding rule, `@5` that a `will_lie` secret may be denied, see [08-knowledge](../08-knowledge/01-facts-and-knowledge.md); `@6` the mystery's note on the villager in the persona, such as the culprit's guilt, see [11-mystery](../11-mystery/01-the-seed.md)). **Changing the wording means bumping the version** and comparing harness runs before and after ([prompt-change skill](../../.claude/skills/prompt-change/SKILL.md)).

- **System message:** safety guardrails, the role-play ("You are Mara, a villager in a small village. Stay in character. You know only what is written below… Only state things you know or remember. If unsure, say so."), the world rules, the fixed character profile, and how to reply (one JSON object with `thought`, `intent`, `say`, and `plan`, with the seven step shapes listed).
- **User message:** current needs and the mystery note (`personaStateBlock`), goals, what the villager knows (when they know anything), recalled memories (when there are any), perception, how the villager feels about the people here (when there is something to say), any notices, and the question **"What do you do next?"**

### Fitting a budget

The whole prompt must fit `DEFAULT_PROMPT_BUDGET_TOKENS` (2,000), which leaves a 4k-window model room to answer. The starter prompts are about 600 tokens, so nothing is dropped. If something is too big, `fitToBudget` ([tokens guide](../04-brain/05-starting-up.md)) drops whole blocks, lowest priority first:

| Block | Priority |
|---|---|
| role-play framing, reply format, the question | 100 |
| perception | 95 |
| world rules | 90 |
| fixed persona and current persona state | 85 |
| notices (such as the repeat warning) | 70 |
| goals | 60 |
| what you know (spec 145) | 55 |
| memories | 30 |
| relationships | 50 |

`dropped` lists what was cut, in order, so a log can say so.

## A prompt, in short

For Mara at dawn (shortened):

```
You are Mara, a villager in a small village. Stay in character. …

## How the world works
You have a body. With it you can walk to a named place, pick up something you can see, …
Places: Village Square; The Tavern; The River; …

## Who you are
You are Mara, 41, the chapel keeper. Your traits: careful, proud, soft-spoken, dutiful.
How you speak: Speaks quietly and chooses each word with care. …

## How to reply
Reply with one JSON object and nothing else, with these keys: …

--- user message ---
## Right now
Right now you feel calm, you are rested, and you are not hungry.

## What you want to do today
- Open the chapel and tend its candles
…
Your habit at this time of day (not an order): usually opening the chapel and lighting its candles by now.

## What is around you
Time: Day 1, 06:00 (dawn)
Place: Mara's Cottage
People here: nobody
Things here: nothing notable
You carry: Chapel Key
You heard: nothing

What do you do next?
```

The full text for each starter villager is in the snapshot files [decision.test.ts.snap](../../src/minds/prompts/__snapshots__/decision.test.ts.snap); change the prompt on purpose and the snapshot test tells you.

Spec 350 separates fixed persona text from changing state so local servers can reuse a per-character prefix. Safety wording entered at @7/@8; @9 changes block placement. The legacy `personaBlock` composes the same profile/state helpers for tools. See [performance measurements](../28-performance/00-overview.md#reusing-a-character-prefix).
