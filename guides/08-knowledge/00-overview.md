# Knowledge and Facts: Overview

Covers: specs 140–152 (the whole `08-knowledge` phase), plus the support check from 197. Last updated: 2026-10-17.

## In one paragraph

The game now keeps **ground truth in code**. A **fact** is a sentence the game knows to be true or false ("Mara had the relic."). The **knowledge map** says who holds which fact, since when, from whom, and whether they believe it. A villager learns a fact by **seeing** it happen or by being **told** it by someone whose claim checks out. Each line of speech that names something a fact is about is sent to a small background model call that lists which facts the line **claims**. Code then judges each claim: the speaker held it (**valid**, listeners learn it), they invented a true fact (**hallucinated**), they denied a truth they hold (**lie**), they repeated a falsehood without knowing better (**mistaken**), or it matched nothing (**unverified**). Everything that is not valid or a lie becomes a **rumor**, never knowledge, so a model making things up can never hand the player a clue. A lie is logged, and when a listener later learns the truth, they trust the liar less.

## The flow

```
 the mystery seed (phase 11) adds facts, secrets and who knows what            [01]
        │
        ▼
 an event matches a fact's witnessedBy pattern → witnesses learn it          [01]
        │   (inside recordObservations, beside their memories)
        ▼
 decision prompt (decision@5): "What you know", secrets marked,               [01]
 a will_lie secret may be denied; "Only state things you know or remember."
        │
        ▼
 the villager says something (a `said` event)
        │
        ▼
 runClaimChecks (background work):                                            [02]
        │   questions dropped; keyword prefilter: does the rest name a subject of any fact?
        │      no  → skipped, no model call (small talk, questions)
        │      yes → claims@2 with ≤15 candidate facts → ≤3 claims
        │            → a match the line's words don't carry is dropped (lineSupportsFact)
        ▼
 applyClaims: judgeClaim for each claim                                       [02]
        ├─ valid        → every villager there learns it (believed if trust ≥ 0)
        ├─ lie          → a lie is logged per listener
        └─ hallucinated / mistaken / unverified → a rumor, heard by the listeners
        │
        ▼
 a claim_checked event per claim (✓ fact / ≈ rumor / ✗ lie in the transcript)
 and claimCounts goes up
        │
        ▼
 later, a listener learns the truth a lie denied → discoverLies → trust −3
```

## What each spec added

| Spec | What | Guide |
|---|---|---|
| 140 | `Fact` and `FactSchema` | [01](01-facts-and-knowledge.md) |
| 141 | `WorldState.facts` and `addFact` | [01](01-facts-and-knowledge.md) |
| 142 | The knowledge map: `knows`, `learn` | [01](01-facts-and-knowledge.md) |
| 143 | Secrets: `addSecret`, `isSecretFor` | [01](01-facts-and-knowledge.md) |
| 144 | Facts from witnessed events | [01](01-facts-and-knowledge.md) |
| 145 | The known-facts block and the grounding rule (`decision@4`) | [01](01-facts-and-knowledge.md) |
| 146 | The claim reply schema, built from the candidates | [02](02-checking-claims.md) |
| 147 | The claims prompt (now `claims@2`), the prefilter, the background run | [02](02-checking-claims.md) |
| 197 | The support check: questions, subjects, cue words, denials | [02](02-checking-claims.md) |
| 148 | Judging claims | [02](02-checking-claims.md) |
| 149 | Rumors | [02](02-checking-claims.md) |
| 150 | Facts move by speech | [02](02-checking-claims.md) |
| 151 | Lies: the deny instruction (`decision@5`), the log, the trust drop | [01](01-facts-and-knowledge.md), [02](02-checking-claims.md) |
| 152 | Claims in the transcript and the counts | [02](02-checking-claims.md) |

## What is not built

- **Facts come from the mystery seed.** A new world has none; `applyMysterySeed` adds the stolen relic's 11 facts ([11-mystery](../11-mystery/01-the-seed.md)). Without a seed the layer is quiet: the prefilter finds nothing, so no claim call is made. The knowledge tests use four sample facts from [knowledge/test-support.ts](../../src/sim/knowledge/test-support.ts).
- **The player is a listener since phase 10** (spec 170): they learn facts from valid claims (always believed) and hear rumors, and both go into their journal ([10-player-in-sim](../10-player-in-sim/02-what-the-player-learns.md)).
- **Who runs the claim checks.** `runClaimChecks` runs inside `runBackgroundWork`, which the harness calls at every stop; the worker runs `runClaimChecksOn` on the live world (inside the background work, after a conversation round, and when a talk with the player ends).
- **Real-model quality is untested.** All of this runs on scripted answers. Whether a small model matches lines to the right fact ids, and how often villagers hallucinate, are measured later (the run report's hallucination rate, spec 190).
- **Low confidence is not filtered.** The model's `confidence` is validated but not used yet.

## Every file

| File | What it holds |
|---|---|
| [sim/knowledge/facts.ts](../../src/sim/knowledge/facts.ts) | `Fact`, `FactSchema`, `WitnessPatternSchema`, `matchesPattern` |
| [sim/knowledge/registry.ts](../../src/sim/knowledge/registry.ts) | `addFact`, `factOf`, `allFacts` |
| [sim/knowledge/knowledge.ts](../../src/sim/knowledge/knowledge.ts) | `knows`, `believes`, `knownFact`, `learn`, `believedFacts` |
| [sim/knowledge/secrets.ts](../../src/sim/knowledge/secrets.ts) | `Secrecy`, `addSecret`, `secrecyOf`, `isSecretFor` |
| [sim/knowledge/witness.ts](../../src/sim/knowledge/witness.ts) | `learnWitnessedFacts` |
| [sim/knowledge/claim-category.ts](../../src/sim/knowledge/claim-category.ts) | `ClaimCategory`, `RumorCategory`, `ClaimCounts` |
| [sim/knowledge/claims.ts](../../src/sim/knowledge/claims.ts) | `judgeClaim`, `applyClaims`, `ClaimInput` |
| [sim/knowledge/rumors.ts](../../src/sim/knowledge/rumors.ts) | `Rumor`, `spreadRumor`, `normalizeStatement` |
| [sim/knowledge/transfer.ts](../../src/sim/knowledge/transfer.ts) | `listenersAt`, `transferFact`, `BELIEF_TRUST_THRESHOLD` |
| [sim/knowledge/lies.ts](../../src/sim/knowledge/lies.ts) | `Lie`, `recordLie`, `discoverLies`, `undiscoveredLiesTo` |
| [sim/knowledge/test-support.ts](../../src/sim/knowledge/test-support.ts) | Sample facts and helpers for tests only |
| [minds/prompts/blocks/known-facts.ts](../../src/minds/prompts/blocks/known-facts.ts) | `knownFactsBlock`, `GROUNDING_RULE`, `SECRET_MARKS` |
| [minds/claims/schema.ts](../../src/minds/claims/schema.ts) | `claimSchemaFor`, `CLAIMS_MAX` |
| [minds/claims/candidates.ts](../../src/minds/claims/candidates.ts) | `worthChecking`, `mentionedSubjects`, `claimCandidates`, `MAX_CANDIDATES` |
| [minds/claims/support.ts](../../src/minds/claims/support.ts) | `assertedText`, `lineSupportsFact`, `cueWords`, `stemOf`, `nameWords` |
| [minds/prompts/claims.ts](../../src/minds/prompts/claims.ts) | `claims@2`: `buildClaimsPrompt` |
| [minds/claims/extract.ts](../../src/minds/claims/extract.ts) | `extractClaims`, `runClaimChecks` |
