# Checking Claims: Rumors, Fact Transfer, and Lies

Covers: specs 146–152, and the support check added by the phase 0 gate (197). Files: [minds/claims/](../../src/minds/claims/) (`schema.ts`, `candidates.ts`, `support.ts`, `extract.ts`), [minds/prompts/claims.ts](../../src/minds/prompts/claims.ts), [sim/knowledge/](../../src/sim/knowledge/) (`claims.ts`, `rumors.ts`, `transfer.ts`, `lies.ts`, `claim-category.ts`). Last updated: 2026-10-26.

## The idea

After someone speaks, two separate jobs happen:

1. **Matching** (a model, in `src/minds`): which facts does this line assert? The model only maps words to fact ids. It is never told which facts are true and never decides anything.
2. **Judging** (code, in `src/sim`): was the speaker allowed to say it, and what follows? Only this step changes the world.

Keeping them apart means a confused model can at worst mislabel a line; it cannot create knowledge. And since a mislabelled line can still teach the wrong fact, code also checks each match against the line's own words before it is judged (step 3b).

## Step 1: is the line worth checking? (spec 147)

Questions are never claims, so first `assertedText` ([support.ts](../../src/minds/claims/support.ts)) drops every sentence with a question mark. "Did Mara take the relic?" is left with nothing and costs no call; "Mara took it. Did you know?" is checked as "Mara took it."

Most speech is small talk, and a model call per line would be wasteful. `worthChecking(world, text, names)` ([candidates.ts](../../src/minds/claims/candidates.ts)) is a keyword prefilter: it collects every **subject** of every fact, and for each the words that name it: the display name without a leading "the" ("chapel"), the object's or place's aliases ("charm", "lamp"), and the name in the id ("relic"). The line passes if any of them appears as a whole word, ignoring case. People rarely say their own name, so **"I"** (and "me", "my", "mine", …) counts as naming the **speaker**, and **"you"** ("your", …) as naming the one **spoken to**, when they are a subject of some fact (`SpeechParties`): "I owe the miller money" from Tom is checked, "Lovely weather" is not. "Good morning, lovely weather." names nothing and costs nothing; "I saw Mara today." names a subject and is checked.

It errs on the side of checking: naming Mara in passing triggers a call that may well find no claims. That is cheap compared to missing a real claim.

## Step 2: which facts to offer

`claimCandidates(world, text, locationId, names)` picks at most **15** facts: every clue, plus every fact about someone or something **named in the line** or **present** (the people there, the place, things on the ground there or carried by someone there). Facts about named subjects come first, then by importance, then by id. True and false facts are both offered, so a denial ("I never touched it") can be matched to the false fact it states.

## Step 3: the call (specs 146, 147)

`claimSchemaFor(candidateIds)` ([schema.ts](../../src/minds/claims/schema.ts)) builds the reply schema **for this call**:

```json
{ "claims": [ { "factId": "fact:tom-owes-money" | … | null, "statement": "Tom owes the miller.", "confidence": 0.9 } ] }
```

`factId` is an enum of exactly the offered ids, or null, so a made-up id fails validation (and gets the brain's one retry) instead of reaching code. At most 3 claims. With no candidates, `factId` can only be null.

The prompt, `claims@2` ([prompts/claims.ts](../../src/minds/prompts/claims.ts)), says what a claim is (who did what, where something is, what someone owns or owes; not greetings, feelings, questions or plans), that a fact's id is only for a line that says what the fact says (naming the same people is not enough), and that a denial does not state the fact it denies, with three short examples about a made-up cart. It gives the speaker's name, the line as a JSON string (or with the player-text guard when the player said it), and the candidates as `id: statement`. It never says which are true.

`extractClaims` asks at **`background`** priority and returns the claims, or `null` when the prefilter said no.

## Step 3b: does the line carry it? (found by the phase 0 gate)

On a small model (`qwen2.5:1.5b`), `claims@1` matched almost any line that mentioned the relic to a relic fact. Mara's "I've seen no unusual activity since the relic went missing" came back as `fact:mara-took-relic`; she holds that fact, so it was judged valid and Elda learned it. The secret "leaked" on day 1 without a confession, and the mystery was solved the same evening.

So `extractClaims` keeps a matched fact only if `lineSupportsFact` ([support.ts](../../src/minds/claims/support.ts)) agrees. Some sentence of the line that isn't a question must:

1. **name the fact's subjects**: everyone it is about ("I" being the speaker, "you" the one spoken to) and at least one of the things or places. "I've been the one taking care of it" names Mara but not the relic.
2. **use one of its cue words**: the fact's `cues` in the content ("took", "stole", "stolen", …), or, without them, the statement's own words minus names and small words. Words match by stem (`stemOf`: "argued", "argue" and "arguing" are one word; "mill" and "miller" are not).
2b. **name the people doing it just before the cue word** (within six words): "I took the relic" and "it might have been Mara who took the relic" pass; "The relic was indeed taken last night, and I've been keeping a close eye on the area" (a real `claims@2` reply from Mara) does not, because her "I" comes after "taken".
3. **deny the cue word exactly when the fact is a denial**: a "not", "never" or "-n't" up to three words before it. "I never took the relic" does not state `fact:mara-took-relic`, but does state `fact:mara-never-touched` ("never touched" / "never took").

A match that fails is dropped (logged at debug) and nobody learns anything from it. A claim with no fact (`null`) is kept and becomes a rumour as before. On every logged real-model claim call so far (1,429 calls, `claims@1` and `claims@2`, 1,607 fact matches), the question rule and this check leave 59 matches, and none of them is Mara saying her own secret.

`runClaimChecks(world, brain, { cast })` ([extract.ts](../../src/minds/claims/extract.ts)) goes through every `said` event since the cursor `world.claimsCheckedUpTo`, oldest first, one at a time, and applies each answer before the next line. A failed call is logged and the line is not tried again. It runs first inside `runBackgroundWork`, so it never holds up a decision.

**On the live world (phase 13).** In the game several things can check claims at once (the background work, and the player's conversation when it ends), and ticks add new lines while a call is out. So `runClaimChecksOn(ref, …)` claims each event before its call (it moves the cursor to that event first, so a second run started meanwhile skips it), and at the end moves the cursor past the events it added but stops before any `said` line nobody has looked at yet, such as one a tick added during a call. On a world nobody else changes, that is the last event, exactly as before; `runClaimChecks` wraps it with a private handle ([the mind loop](../05-npc-decisions/05-the-mind-loop.md)).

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


## Complete things-only claims (gate repair,2026-10-26)

`lineSupportsFact` requires every object/place subject for a fact without actors. “Keep the relic hidden” cannot teach that the relic is under the well. A line naming both relic and well can still support that fact. Actor facts retain the existing actor-before-cue rule and require at least one named object/place when present. The agent-valued-relic fact's subject metadata now lists only the relic, matching its unchanged statement; it never stated a chapel location. The seed is not marked final.
