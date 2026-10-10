# Asking the Referee

Covers: specs 113, 114, 115. Files: [schema.ts](../../src/minds/referee/schema.ts), [request.ts](../../src/minds/referee/request.ts), [prompts/referee.ts](../../src/minds/prompts/referee.ts), [referee.ts](../../src/minds/referee/referee.ts). Tests beside each (the prompt has file snapshots in `src/minds/prompts/__snapshots__`). Last updated: 2026-10-11.

## What the referee may answer (spec 113)

`RefereeVerdictSchema` is the exact JSON it returns:

| Field | Meaning |
|---|---|
| `possible` | Could a person physically do this here and now? |
| `reason` | One short sentence why (up to 160 characters). Shown to the villager if the answer is no |
| `steps` | Up to 3 ordinary steps that carry it out (the same shapes as a plan's steps); empty if impossible |
| `propertyChanges` | Up to 3 of `{ object, property, value }`: a thing named by its name, a property, and its new value |
| `narration` | One sentence telling what happens, for anyone watching (up to 160 characters; may be empty) |

The key safety is in `property`. It is not free text: it is the **closed vocabulary** (`wet`, `lit`, `broken`, `open`, `locked`, `hidden`, `edible`, `heavy`, `tieable`, `flammable`, `sharp`, `dirty`, `length_m`, `uses_left`, `value`), so the model cannot invent one. A name outside the list makes the whole reply invalid, and the value must be the right kind (true or false for a flag, a number for a number). The brain's one retry then gets a second chance, and if that fails too the call is an error ([the brain's rules](../04-brain/02-asking-a-model.md)).

## The prompt: `referee@1` (spec 114)

[buildRefereePrompt](../../src/minds/prompts/referee.ts) is a pure function, like the decision prompt. It says:

- **System message.** You are the referee. Be strict about physics (no flying, walls, or magic) and fair about ordinary effort (wading, digging, climbing). Judge the body and the world, not whether it is wise. Never invent things that aren't listed. What you may decide, with the full property list and what each means. The reply format.
- **User message.** Who is trying and where; what is around them (written from their point of view, with a line saying "you" means them); what they want; the one step the ordinary rules could not settle, and why; then the question "Is it possible, and what happens?".

It has a token budget (1,500). If the prompt is too long, the surroundings are dropped before the attempt, and the role, format, and the question itself never go first. Any change to the wording bumps `REFEREE_PROMPT_VERSION` (the `prompt-change` skill), and the three snapshot tests show exactly what changed.

## The call (spec 115)

`referee(world, npcId, request, brain, { cast, priority, signal })` builds the prompt, asks the brain, and returns either the verdict or the brain's error. It **changes nothing**: not the world, and not the call count (whoever makes the call records it, so a call that is never made is never counted). The priority is the one given, which the mind loop sets to the priority of the villager's own decision. It uses the shared queue like any other call ([queue](../04-brain/04-queue-and-logs.md)).
