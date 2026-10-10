# From Names to Actions

Covers: specs 100, 101, 102. Files: [resolve-names.ts](../../src/minds/resolve-names.ts), [decide/map-plan.ts](../../src/minds/decide/map-plan.ts), [decide/precheck.ts](../../src/minds/decide/precheck.ts). Tests beside each. Last updated: 2026-10-10.

## What it is

A model writes `{"type":"pick_up","object":"the rope"}`. The world needs `{ type: "pick_up", objectId: "obj:rope" }`, and needs to be sure it can actually happen. Three small steps do that, none of which asks a model:

1. **Resolve names**: which object, place, or person does that word mean?
2. **Map the plan**: turn every step's names into ids, stopping at the first one that cannot be understood.
3. **Pre-check the plan**: try it on a throwaway copy of the world, stopping at the first step the world would refuse.

## 1. Resolving a name ([resolve-names.ts](../../src/minds/resolve-names.ts))

`resolveObject(name, candidates)`, `resolveActor`, and `resolveLocation` look through a list of candidates (each an id, a name, and optional aliases) and return the id, or `null`. They try, in order, and stop at the first level that finds anything:

| Level | Matches | Example |
|---|---|---|
| 1. exact | the name exactly as written | `Rope` → the Rope |
| 2. forgiving | ignoring case, extra spaces, punctuation at the ends, and a leading *the / a / an / some / my / your* | `the rope`, `rope ` → the Rope |
| 3. alias | an alias from content, the same forgiving way | `the pub` → The Tavern; `key` → the Chapel Key |
| 4. typos | the closest name or alias within a small number of single-letter edits | `chapl key` → the Chapel Key |

How many typos are allowed depends on the length: none up to 4 letters, one up to 8, two beyond. So `rop` does **not** become `rope`, and swapping two letters (`candel`) counts as two edits, which a six-letter name does not allow.

**If a word fits more than one thing equally well at a level, the answer is `null`** and later levels are not tried. "Cottage" fits three cottages, so it resolves to nothing: guessing would send a villager to the wrong place or hand over the wrong thing.

Where the candidates come from (`buildNameBook`, once per decision):

- **Objects**: every object that still exists (not "gone"), with its `aliases`.
- **Places**: every location, with its `aliases`.
- **People**: every villager by name, **and by role** ("the fisherman", "the chapel keeper"), plus the player ("the newcomer", "the player", "the stranger").

Aliases live in the content ([starter content](../02-world-model/10-starter-content.md)); no alias belongs to two things (a test checks).

## 2. Mapping the plan (`mapPlan`)

`mapPlan(proposed, world, npcId, cast)` returns `{ actions, unmapped, problem }`:

- `actions`: the steps that were understood, in order, as real actions.
- `unmapped`: the first step that could not be, **and every step after it**. Order matters in a plan, so a bad step is never skipped to reach a later good one.
- `problem`: why the first one failed: `nothing called "sword"`, `no place called "the moon"`, `nobody called "Gareth"`.

A few friendly rules, because they are what villagers naturally say:

- **Home**: `home`, `back home`, `my home`, `my house`, `my cottage` mean *the speaker's own* home. This depends on who is speaking, so it is not a content alias.
- **Use on…**: `on` can be another thing, a person, or yourself (`myself`, `me`). If it names a **place** ("use the bucket on the well"), the target is simply the place where the villager is, which is the default.
- **Say**: a line with nothing in it, or addressed to someone unknown, is unmapped.

## 3. Pre-checking the plan (`precheckPlan`)

Mapping only knows the names exist. It does not know whether the rope is *here*. `precheckPlan(world, npcId, actions)` tries the actions one by one, as the villager, on a **copy** of the world (worlds are immutable, so the real one is never touched), using the world's own rules (`performAction`). It returns `{ valid, failure }`: the steps before the first refusal, and that step with the world's reason (`index`, `action`, `rejection`).

The trick is that later steps depend on earlier ones. After each step the villager's own action is finished on the copy (a walk ends where it was going, and the copy's clock moves up to that moment), so "walk to the farm, then pick up the rope" is judged with the villager standing at the farm:

| Plan | Result |
|---|---|
| pick up the rope (from the cottage) | step 1 refused: `not_here` ("The rope isn't here.") |
| walk to the farm, pick up the rope | both fine |
| walk to the chapel, pick up the candle, pick up the rope | first two fine, third refused: `not_here` |

This is a prediction by the rules, not a promise: it ignores what other villagers do in the meantime (Tom may take the candle before Mara gets there; the transcript example in [the mind loop](05-the-mind-loop.md) shows exactly that, and the real step is then refused when it runs).

## Cost

Resolving a name compares it with every candidate (a few dozen), with a small table for the typo check. Mapping is linear in the plan (at most 5 steps). The pre-check does at most five actions' worth of work. Nothing grows with the length of the game.
