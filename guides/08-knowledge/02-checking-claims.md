# Checking Claims: Rumors, Fact Transfer, and Lies

Covers: specs 146–152. Files: [minds/claims/](../../src/minds/claims/) (`schema.ts`, `candidates.ts`, `extract.ts`), [minds/prompts/claims.ts](../../src/minds/prompts/claims.ts), [sim/knowledge/](../../src/sim/knowledge/) (`claims.ts`, `rumors.ts`, `transfer.ts`, `lies.ts`, `claim-category.ts`). Last updated: 2026-10-14.

## The idea

After someone speaks, two separate jobs happen:

1. **Matching** (a model, in `src/minds`): which facts does this line assert? The model only maps words to fact ids. It is never told which facts are true and never decides anything.
2. **Judging** (code, in `src/sim`): was the speaker allowed to say it, and what follows? Only this step changes the world.

Keeping them apart means a confused model can at worst mislabel a line; it cannot create knowledge.

## Step 1: is the line worth checking? (spec 147)

Most speech is small talk, and a model call per line would be wasteful. `worthChecking(world, text, names)` ([candidates.ts](../../src/minds/claims/candidates.ts)) is a keyword prefilter: it collects every **subject** of every fact, and for each the words that name it: the display name without a leading "the" ("chapel"), the object's or place's aliases ("charm", "lamp"), and the name in the id ("relic"). The line passes if any of them appears as a whole word, ignoring case. People rarely say their own name, so **"I"** (and "me", "my", "mine", …) counts as naming the **speaker**, and **"you"** ("your", …) as naming the one **spoken to**, when they are a subject of some fact (`SpeechParties`): "I owe the miller money" from Tom is checked, "Lovely weather" is not. "Good morning, lovely weather." names nothing and costs nothing; "Have you seen Mara today?" names a subject and is checked.

It errs on the side of checking: naming Mara in passing triggers a call that may well find no claims. That is cheap compared to missing a real claim.

## Step 2: which facts to offer

`claimCandidates(world, text, locationId, names)` picks at most **15** facts: every clue, plus every fact about someone or something **named in the line** or **present** (the people there, the place, things on the ground there or carried by someone there). Facts about named subjects come first, then by importance, then by id. True and false facts are both offered, so a denial ("I never touched it") can be matched to the false fact it states.

## Step 3: the call (specs 146, 147)

`claimSchemaFor(candidateIds)` ([schema.ts](../../src/minds/claims/schema.ts)) builds the reply schema **for this call**:

```json
{ "claims": [ { "factId": "fact:tom-owes-money" | … | null, "statement": "Tom owes the miller.", "confidence": 0.9 } ] }
```

`factId` is an enum of exactly the offered ids, or null, so a made-up id fails validation (and gets the brain's one retry) instead of reaching code. At most 3 claims. With no candidates, `factId` can only be null.

The prompt, `claims@1` ([prompts/claims.ts](../../src/minds/prompts/claims.ts)), says what a claim is (who did what, where something is, what someone owns or owes; not greetings, feelings, questions or plans), gives the speaker's name, the line as a JSON string (or with the player-text guard when the player said it), and the candidates as `id: statement`. It never says which are true.

`extractClaims` asks at **`background`** priority and returns the claims, or `null` when the prefilter said no.

`runClaimChecks(world, brain, { cast })` ([extract.ts](../../src/minds/claims/extract.ts)) goes through every `said` event since the cursor `world.claimsCheckedUpTo`, oldest first, one at a time, and applies each answer before the next line. A failed call is logged and the line is not tried again. It runs first inside `runBackgroundWork`, so it never holds up a decision.

## Step 4: judging (spec 148)

`judgeClaim(world, speaker, factId)` ([claims.ts](../../src/sim/knowledge/claims.ts)), in this order:

| Case | Category |
|---|---|
| no fact (null), or one the world doesn't have | `unverified` |
| a false fact, while the speaker **believes** a truth it contradicts | `lie` |
| a fact the speaker holds | `valid` |
| a true fact they don't hold | `hallucinated` |
| a false fact they don't hold and know no better about | `mistaken` |

Two choices the spec left open:

- **Lie comes before valid.** If Mara knows she took the relic and has also heard "Mara never touched it", saying the denial is still a lie.
- **Passing on a falsehood you were told is valid.** If Tom holds the false fact (from the seed, say), repeating it is allowed: he is saying what he holds. Listeners then hold it too. Only lies never transfer.

## Step 5: what follows (specs 149–152)

`applyClaims(world, saidEvent, claims)` takes each claim in order (a fact claimed twice in one line counts once). The **listeners** are the villagers at the place when this runs, except the speaker, and the player if they are there (spec 170) (`listenersAt`), the same rule memories use.

- **`valid` → the fact moves** (spec 150, [transfer.ts](../../src/sim/knowledge/transfer.ts)). Every listener learns it with the speaker as the source. They **believe** it if their trust in the speaker is at least 0 (`BELIEF_TRUST_THRESHOLD`); otherwise they hold it without believing it. Someone who already holds it keeps what they had.
- **`hallucinated`, `mistaken`, `unverified` → a rumor** (spec 149, [rumors.ts](../../src/sim/knowledge/rumors.ts)). `spreadRumor` starts one (`rumor:N`) with the statement, who said it first (`origin`), who heard it, its category and fact (if any). If the same rumor exists (the same fact, or for a claim with no fact the same statement ignoring case, spacing and end punctuation), its `heardBy` grows instead. **Rumors never enter the knowledge map**: hearing one teaches nothing you can claim, so it can never become a clue.
- **`lie` → logged** (spec 151, [lies.ts](../../src/sim/knowledge/lies.ts)). `recordLie` adds `{ speaker, listener, factId, time, saidEventId, discovered: false }` per listener. The same undiscovered lie to the same listener is not logged twice. Listeners learn nothing and nobody notices.
- Every claim leaves a **`claim_checked` event** at the place it was said, and `world.claimCounts[category]` goes up by one (spec 152).

### Finding out about a lie

Whenever anyone learns a fact (by seeing, being told, or the seed), `learn` calls `discoverLies`: every undiscovered lie told to them whose false fact **contradicts** what they just learned is marked discovered, and their trust in the liar drops by the `lied` rule (**−3**). It happens once per lie. A worked run from [lies.test.ts](../../src/sim/knowledge/lies.test.ts): Mara saw herself take the relic, tells Tom and Elda "I never touched the relic", and both get a lie logged. Their trust in her is unchanged. Later Tom sees what happened (learns `fact:mara-had-relic`): his trust in Mara drops by 3; Elda's does not.

## The transcript (spec 152)

`describeEvent` prints a `claim_checked` event on its own indented line right after the speech:

```
Mara said: "I never touched the relic. Tom owes money, and I saw a lantern by the well."
  ✗ lie: fact:mara-never-touched-relic
  ✓ fact:tom-owes-money
  ≈ rumor: "There was a lantern by the well."
```

(That output is the snapshot in [claims.test.ts](../../src/sim/knowledge/claims.test.ts), from scripted claims.) No colours. The event reads the same from every viewpoint, and memories skip it (it is in `UNREMEMBERED_EVENTS`): villagers don't perceive the game's bookkeeping.

## The checker

`checkInvariants` now also rejects: a fact stored under another id or contradicting a missing fact; knowledge held by an unknown actor, about a missing fact, or learned in the future; a secret of an unknown villager or fact; a rumor or lie naming unknown actors or facts; a lie about anything but a false fact; a negative claim count; and `claimsCheckedUpTo` past the last event handed out.
