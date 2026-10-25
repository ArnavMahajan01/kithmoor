# The Seed: One File, One Mystery

Covers: specs 172–176. Files: [sim/mystery/types.ts](../../src/sim/mystery/types.ts), [apply.ts](../../src/sim/mystery/apply.ts), [solvable.ts](../../src/sim/mystery/solvable.ts), [persona.ts](../../src/sim/mystery/persona.ts), [content/mysteries/stolen-relic.ts](../../src/content/mysteries/stolen-relic.ts). Last updated: 2026-10-26.

## Why a mystery is data

The mystery's truth must live in code, never in what a model says (architecture invariant 6), and a new mystery should be new content, not new code (invariant 10). So a whole mystery is one value, `MysterySeed`, checked by `MysterySeedSchema`.

## What a seed holds (spec 172)

| Field | What it is |
|---|---|
| `id`, `title`, `premise` | Which mystery, and the situation in a few sentences (shown in the ending, never to a model as truth) |
| `facts` | Every fact, true and false ([08-knowledge](../08-knowledge/01-facts-and-knowledge.md)) |
| `secrets` | `{ npc, factId, secrecy }`: what a villager hides, and how (`guarded`, `will_lie`, `shame`) |
| `initialKnowledge` | `{ actor, factId }`: who holds which fact at the start |
| `placements` | Where objects start, replacing the content's places for the objects named |
| `properties` | Object properties at the start, from the closed vocabulary (the relic is `hidden`) |
| `pinnedGoals` | Goals reflection can never remove ([07-memory](../07-memory/03-reflection.md)) |
| `personaNotes` | A line added to a villager's persona while this mystery runs (spec 175) |
| `solution` | `{ culprit, requiredFactIds }`: who did it, and the facts the player must hold |
| `timeline` | Fixed things that happen at set times ([02](02-timeline-and-director.md)) |
| `nudges` | The ways the director may expose a clue ([02](02-timeline-and-director.md)) |

The schema also checks the seed **against itself**: fact ids are unique; secrets, knowledge, the solution, timeline lessons, nudges and `contradicts` may only name the seed's own facts; the solution's facts must be true clue facts; the culprit is a villager id.

## Applying it (spec 173)

`applyMysterySeed(world, seed)` parses the seed, then checks it against the world (`seedProblems`: every villager, object and place it names exists) and that it can be solved (`checkSolvable`, below). Any problem throws, listing them all: a bad seed is a bug in the content. Then, in order:

1. adds every fact (`addFact`);
2. moves the seed's objects and sets their properties;
3. adds the secrets;
4. the starting knowledge is learned, source `seed`, believed;
5. pins the goals (first in each villager's goal list);
6. sets `world.mystery` (`MysteryState`): the solution, the timeline with nothing done yet, the nudges with none made, the persona notes, an empty progress record.

No events are emitted: this is how the world starts, not something that happened in it. Then `assertInvariants` runs. The checker now also checks the mystery: a real culprit, real facts in the solution, timeline and nudges, timeline events marked done that exist, director goals that are real pinned goals, and no outcome without a mystery.

A world can hold one mystery; applying a second throws.

## The stolen relic (spec 174)

| Fact | True? | Clue? | Who knows at the start |
|---|---|---|---|
| Mara took the relic from the chapel. | yes | yes | Mara (secret, `will_lie`) |
| The relic is hidden under the loose stone of the old well. | yes | **needed** | Mara (secret, `will_lie`); shown to anyone who picks it up there |
| Someone carried a lantern near the old well at midnight. | yes | **needed** | Tom |
| Mara argued with the bishop's agent last week. | yes | **needed** | Elda, Mara |
| The chapel key is always on Mara's belt. | yes | **needed** | everyone |
| Mara believes the chapel means to sell the relic to pay its debts. | yes | yes | Mara (secret, `guarded`) |
| The bishop's agent came to value the relic for a sale. | yes | no | taught by the day 3 timeline |
| Tom owes the miller money. | yes | no | Tom (secret, `shame`) |
| Tom was near the chapel that evening. | yes | no | Tom, Elda |
| Mara never touched the relic. | **no** | no | contradicts "Mara took the relic", so Mara saying it is a lie |
| Tom took the relic. | **no** | no | contradicts the same, so Mara blaming Tom is a lie too |

The relic starts **at the well with `hidden: true`**, so perception leaves it out and nobody can pick it up; the lantern starts at Mara's cottage; the key is on Mara's belt (from the starter content). Pinned goals: Mara "Keep the relic safe until you decide what's right", Elda "Find out what happened to the chapel's relic", Tom "Pay the miller back before Sunday".

## The culprit's guardrails (spec 175)

The culprit shouldn't confess on day one, or act randomly guilty. Three things, all data, none forcing a line:

- her secrets are `will_lie`, so her "What you know" block marks them "(you keep this to yourself; if anyone asks, you may deny it or change the subject)";
- her pinned goal keeps the relic on her mind;
- her **persona note** (`personaNotes`, read with `personaNoteOf`) is added to "Who you are": *"You took the relic, and the guilt sits heavy on you. It grows when someone you trust asks you about it directly."*

`personaBlock(profile, state, note)` adds the note after the backstory. It reaches the decision prompt (`decision@6`), the turn prompt (`turn@2`) and the reply to the player (`reply@2`); a test snapshots Mara's decision and reply prompts. Whether she actually holds out on day one is for the phase 0 gate to measure with a real model.

## Can it be solved at all? (spec 176)

`checkSolvable(seed)` is a check with no simulation: every required fact must start in some **villager's** head, or be shown by an event (`witnessedBy`), or be taught by a timeline event. The player's own starting knowledge doesn't count. It returns one line per fact that fails; `applyMysterySeed` refuses a seed with any.

For the relic it passes. Take Tom's knowledge away and it fails: nobody else saw the lantern.


## Code guards deliberate secrets (gate repair,2026-10-26)

`guardSecretSpeech` in [secret-speech.ts](../../src/minds/secret-speech.ts) checks lexical assertions against the speaker's `will_lie` facts, using `lineSupportsFact`. A match becomes the profile's in-character deflection. Decision/planned speech, referee-added speech and narration, NPC turns and buffered player replies use this guard before public events/publication. Private thoughts and model logs retain their existing private roles. Denials and ordinary speech remain available. This does not guarantee detection of every paraphrase.

`confessionEarned` permits a direct relevant player question on or after day3 only when the player already believes two required clues outside that speaker's secrets and the speaker's trust is at least neutral. The policy uses mystery/knowledge data without Mara-specific branches. It permits a model confession rather than forcing a line or teaching a fact. Normal claim validation still controls learning.

The author deferred real-model evaluations until the RTX5090 server becomes available and prohibited local model runs. A deterministic mock comparison and unit/replay checks establish mechanics, not mystery quality. The two10-seed/30-day quality batches remain pending while the larger cast and game flow are implemented.
