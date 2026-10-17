# Facts, Knowledge, Secrets, and What a Villager Knows

Covers: specs 140–145 and the prompt half of 151. Files: [sim/knowledge/](../../src/sim/knowledge/) (`facts.ts`, `registry.ts`, `knowledge.ts`, `secrets.ts`, `witness.ts`), [minds/prompts/blocks/known-facts.ts](../../src/minds/prompts/blocks/known-facts.ts). Last updated: 2026-10-17.

## Why facts live in code

A small model will happily say "I saw Tom take the relic" whether or not anything like that happened. If the game believed it, the mystery would be whatever the model made up that day. So the truth is kept as plain data that only code writes: a fixed set of **facts**, and a **knowledge map** of who holds which. What a villager says is checked against that map ([02](02-checking-claims.md)); the model is never the judge of what is true (architecture invariants 5 and 6).

## A fact (spec 140)

[facts.ts](../../src/sim/knowledge/facts.ts):

```ts
{
  id: "fact:mara-had-relic",
  statement: "Mara had the relic.",          // one plain sentence, at most 200 characters
  subjects: ["npc:mara", "obj:relic"],        // who and what it is about (actors, objects, places)
  truth: true,                                // false facts exist too: things someone might wrongly say
  importance: 9,                              // 1–10, orders the known-facts block
  clue: true,                                 // helps solve the mystery (the journal keeps these)
  contradicts: [...],                         // only on a false fact: the true facts it denies
  witnessedBy: [{ type: "picked_up", actorId: "npc:mara", objectId: "obj:relic" }],
  cues: ["had", "took", "stole", "stolen"],   // optional: words that say it (the claim support check, 02)
}
```

`FactSchema` checks all of it (a bad id, no subjects, importance outside 1–10, an unknown field are all errors).

**False facts and `contradicts`.** "Mara never touched the relic." is a false fact with `contradicts: ["fact:mara-had-relic"]`. It exists so a denial can be matched to something: when Mara says it while holding the truth, code can call it a lie. This field is not in the spec's list; it was added because spec 148 needs to know which truth a false claim contradicts.

**`cues`** (optional, added by the phase 0 gate, 197) are lowercase words that say what the fact says. A line only asserts the fact if it uses one of them ([02](02-checking-claims.md), step 3b); without `cues`, the statement's own words are used, minus names and small words. Every fact in the stolen relic lists them.

## The registry (spec 141)

`WorldState.facts` holds every fact by id ([registry.ts](../../src/sim/knowledge/registry.ts)). `addFact(world, fact)` validates the fact and adds it; adding an id that already exists throws, because **facts are never replaced or deleted**: knowledge, lies, rumors and the mystery's solution point at them by id. `allFacts` lists them in id order, so anything that walks them is deterministic.

## The knowledge map (spec 142)

`WorldState.knowledge` is `actor → fact → { learnedAt, source, believed }` ([knowledge.ts](../../src/sim/knowledge/knowledge.ts)). The source is who said it (an actor id), `seed` (the mystery seed), or `witnessed`.

- `learn(world, actor, fact, source, believed = true)` adds an entry. **Learning twice keeps the first entry** (its time, source and belief) and returns the same world, so repeating gossip never rewrites history. Learning something new also checks whether it exposes a lie the actor was told ([02](02-checking-claims.md)).
- `knows` is true for any entry; `believes` only for a believed one. A villager told something by someone they distrust **holds it without believing it**: it doesn't appear in their prompt, but they are not lying if they repeat it.
- `believedFacts(world, actor)` lists what they believe, most important first.

## Secrets (spec 143)

`WorldState.secrets` is `villager → fact → secrecy` ([secrets.ts](../../src/sim/knowledge/secrets.ts)), where secrecy is:

| Level | Meaning |
|---|---|
| `guarded` | They keep it to themselves, but will not lie about it |
| `will_lie` | They may deny it or change the subject when asked |
| `shame` | They keep it to themselves because it embarrasses them |

`addSecret` and `isSecretFor` / `secrecyOf`. The spec wrote `secrets: Record<NpcId, FactId[]>` with a separate secrecy per secret; here the two are one record keyed by fact, so looking a secret up is O(1).

Code never stops a villager from telling a secret. The decision prompt marks it, and if they deny it while holding the truth, claim checking catches the lie.

## Seeing is knowing (spec 144)

A fact's `witnessedBy` lists event patterns: an event `type`, plus any of `actorId`, `locationId`, `objectId`, `recipientId`, `targetId` that must equal the event's own (`matchesPattern`). Fields left out match anything.

`recordObservations` (the memory phase) already works out who witnesses each event. Right after making their memories, it calls `learnWitnessedFacts(world, event, witnesses)` ([witness.ts](../../src/sim/knowledge/witness.ts)): every fact the event matches is learned by every witness, with source `witnessed`. There is no inference: seeing Mara walk out of the chapel teaches nothing unless a fact names that event.

Worked example (the spec's check, in [witness.test.ts](../../src/sim/knowledge/witness.test.ts)): Mara and Tom are in the chapel, Elda is not. Mara picks up the relic. After `recordObservations`, Tom and Mara both hold `fact:mara-had-relic` (source `witnessed`); Elda does not.

Cost: each event is tested against every fact's patterns, O(F × P). The mystery has a handful of facts, so this is cheap.

## What a villager knows, in the prompt (specs 145, 151)

`knownFactsBlock(world, npc)` ([known-facts.ts](../../src/minds/prompts/blocks/known-facts.ts)) writes the facts they believe, at most 10, most important first, using each fact's own sentence (never ids). Secrets get a mark:

```
## What you know
- Mara had the relic. (you keep this to yourself; if anyone asks, you may deny it or change the subject)
- Someone carried a lantern near the old well at midnight. (you keep this to yourself)
- Tom owes money to the miller.
```

`guarded` and `shame` read "(you keep this to yourself)"; `will_lie` adds the permission to deny (spec 151). A villager who believes nothing gets no block.

The decision prompt's opening line now always ends with the **grounding rule**: "Only state things you know or remember. If unsure, say so." It is in the system message, not the block, so it is there even when the villager knows nothing.

The block has priority 55 in the token budget (between goals and relationships). `decide` builds it from the world and passes it in as `knownFacts`. Prompt versions: `decision@4` added the block and the rule (145), `decision@5` the deny wording (151). No harness existed to compare runs before and after; see the follow-ups in the progress tracker.
