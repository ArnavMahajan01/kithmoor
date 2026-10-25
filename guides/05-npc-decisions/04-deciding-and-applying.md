# Deciding and Applying

Covers: specs 103, 104, 105, 109, 110, and `cast.ts`. Files: [decide/decide.ts](../../src/minds/decide/decide.ts), [decide/apply.ts](../../src/minds/decide/apply.ts), [decide/fallback.ts](../../src/minds/decide/fallback.ts), [decide/repeat-guard.ts](../../src/minds/decide/repeat-guard.ts), [cast.ts](../../src/minds/cast.ts). Tests beside each. Last updated: 2026-10-25.

## The cast

A villager's **profile** (name, personality, routine) never changes during a run, so it is not stored in the world state. The minds are handed a `Cast` (the profiles, by id) alongside the world: `createCast(STARTER_NPCS)`. Asking for a villager who is not in the cast throws, because that is a setup mistake.

## Asking: `decide` (spec 103)

`decide(world, npcId, brain, { cast, priority?, signal?, perception? })` builds the prompt for one villager and asks the brain, checking the reply against `DecisionSchema`. It returns the decision, or the brain's error (a timeout, invalid output after the brain's one retry, a server problem). **It changes nothing in the world.**

- The call is named `decision`, carries `PROMPT_VERSION` (so it shows in the call log), and allows 450 tokens of reply.
- `priority` defaults to `far`; the signal can cancel it.
- `perception` is passed in by the mind loop. The loop marks speech as heard *before* the slow call, so `decide` must use the perception taken at that moment; without one it looks at the world as it is now.
- If the villager's last three intents were the same, a notice is added to the prompt (see below).

## Applying: `applyDecision` (spec 104)

`applyDecision(world, npcId, decision, cast)` turns a validated decision into changes, in this order:

1. **Map and pre-check the plan** ([previous guide](03-names-to-actions.md)). Only the part before the first step that cannot be understood or that the world would refuse is kept.
2. **Remember.** `lastThought` and `currentIntent` are set, and the intent is added to `recentIntents` (the last three).
3. **Record.** A `thought` event is added with the thought, the intent, and how each planned step fared: `{ text, ok, reason }`. The reasons are the world's own words ("The rope isn't here.") or ours (`nothing called "sword"`; "an earlier step could not be done"; "no room left in the plan").
4. **Say.** If `say` has words, a `say` action goes **first** in the plan, so the `said` event appears on the next advance of the clock, like any plan step.
5. **Plan.** The plan is set. It holds **five steps in all**, so a spoken line leaves room for four of the planned steps; a fifth is reported as "no room left in the plan".
6. **Next think.** If the plan ended up empty (nothing to do, nothing to say), the villager thinks again after the usual 30 minutes, rather than straight away (otherwise they would think again in the same minute, forever). If there is a plan, finishing it sets the next think, as for any plan.

Steps the code could not map are **ignored** unless the referee is asked about them ([referee guide](../06-referee/00-overview.md)): `applyDecision` takes an optional referee answer and then also applies its verdict (extra steps, narration, property changes, or a refusal). Either way they show in the transcript, so you can see what the model wanted. `analyzeDecision` does the mapping, pre-check, and trigger test without changing the world.

## When the model fails: `applyFallback` (spec 105)

If `decide` returns an error, the world must not stop. `applyFallback` gives the villager something simple to do:

- Their **fallback count** goes up (`fallbacks` on the villager).
- A `thought` event with the text **"…"** records the failed think, so the transcript shows it.
- They get a plan of **one 20-minute wait**, with the activity from their routine for this time of day ("fishing" for Tom at dawn), or "pottering about" if they have none. (A routine that says "sleeping" is for bed at home, so away from home they potter about instead.)
- No retry beyond the brain's own.

### Sleeping at night (spec 109)

If it is **night, the villager is at home, and the decision failed**, the fallback is to sleep until dawn: a plan of `wait` steps labelled "sleeping" that add up to the time until 05:00 (a wait is at most 240 minutes, so from 22:00 that is 240 then 180). Sleeping restores energy ([needs](../03-actions/07-needs-and-event-text.md)). Nothing forces anyone home: a villager away from home just potters about. On a *successful* decision at night, a tired villager only gets the line "It is late; you are tired." in their prompt and chooses for themselves.

A test shows a villager who is never answered going to bed at 21:30 and everyone sleeping; a harness run (phase 12) is what will show whether villagers really sleep most of the night with a real model.

## The repeat guard (spec 110)

A villager can get stuck in a loop. Each villager remembers their last three intents (`recentIntents`). When all three are the same (ignoring case, spacing, and a leading "the"), the next prompt gets a notice: **"You have been doing this for a while."** There is no hard block: the villager decides what to do about it. A test runs four rounds against a scripted brain that always says the same thing, and the warning appears only in the fourth prompt.

Spec 330 adds optional `ApplyOptions.thinkGapMinutes`, forwarded to `scheduleNextThink` when an empty decision needs rescheduling. The default remains 30 minutes and non-thought interruption reasons remain immediate.

Safety spec 338 checks generated decision strings, including planned speech, before applyDecision. Blocked decisions receive a checked profile fallback and no proposed plan. Dev raw output is redacted when blocked. The pure simulation still does not call a filter.

Phase 28 derives default decision/referee priority from the player location and its neighbours. Near requests are submitted first, but results remain applied in stable NPC ID order. Explicit tool priorities still override the default.

Under phase 28 queue pressure, a code-owned admission hook may bypass a distant unpinned NPC decision and start a checked routine wait with a short code-authored memory. The hook is checked after memory preparation too, so congestion arising within the batch is covered. It does not manufacture a Brain response, call ID or model summary.
