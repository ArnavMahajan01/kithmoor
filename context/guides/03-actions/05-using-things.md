# Using Things (`use` and the use rules)

Covers: specs 062, 063, 064, 065. Files: [use-rules.ts](../../../src/sim/actions/use-rules.ts), [use-match.ts](../../../src/sim/actions/use-match.ts), [use.ts](../../../src/sim/actions/use.ts); data in [src/content/use-rules.ts](../../../src/content/use-rules.ts). Tests: [use-rules.test.ts](../../../src/sim/actions/use-rules.test.ts), [use-match.test.ts](../../../src/sim/actions/use-match.test.ts), [use.test.ts](../../../src/sim/actions/use.test.ts), [starter-use-rules.test.ts](../../../src/sim/starter-use-rules.test.ts). Last updated: 2026-10-10.

## The idea

A villager can try to use anything: light a lantern, unlock a chest, dig, eat. The world doesn't have special code for each. Instead it has a **list of rules**, written as data, that say "when an object like *this* is used on a target like *that*, *this* happens". The code only knows how to match a rule and apply it. Adding a new outcome means adding a rule to [src/content/use-rules.ts](../../../src/content/use-rules.ts), not writing new logic (architecture rule 10).

Because the outcomes are rules over **tags and properties**, they work for any object that has those: the "light" rule lights the lantern and the candle, because both have the tag `light`.

## What a rule looks like

```ts
{
  id: "unlock-container",
  when: { objectTags: ["key"], targetTags: ["container"], targetProps: { locked: true } },
  effects: [{ on: "target", set: "locked", value: false }],
  minutes: 1,
  message: "You unlock {target} with {object}.",
}
```

| Field | Meaning |
|---|---|
| `id` | A short name, unique among rules |
| `when` | What the object and the target must be like: `objectTags`, `objectProps`, `targetTags`, `targetProps`. Everything listed must hold |
| `effects` | Property changes. Each is `{ on, set, value }` where `set` is a property **from the closed vocabulary** and `value` is the right kind (true/false for a flag, a number for a number). `on` is `object`, `target`, or `here` (every object lying at the user's place that has that property set, used to reveal hidden things) |
| `needs` | Optional change to the user's `hunger` / `energy`, in points (negative lowers) |
| `consumes` | Optional: the used object is used up and leaves the world |
| `minutes` | How long the user is busy afterwards |
| `message` | What happened, in the user's words. `{object}` and `{target}` become the names involved |

`UseRuleSchema` ([use-rules.ts](../../../src/sim/actions/use-rules.ts)) checks all of this: an unknown property, a value of the wrong kind, an unknown `{placeholder}`, or a bad id is rejected. This is invariant 9 again: nothing outside the property vocabulary can change.

## What the object is used on: the target

`use` takes an object and an optional target. What the **target** is decides what the rule's `targetTags` and `targetProps` are compared with:

| You give | The target is | Its tags and properties | Can it be changed by an effect? |
|---|---|---|---|
| nothing | **the place** you are in | the place's tags (e.g. `water`, `work`, `wild`) | no |
| an object (held or here) | that object | its tags and properties | yes |
| yourself | you | tags `person`, `self` | no |
| someone else who is here | them | tag `person` | no |

So "use the bucket" at the river matches a rule that wants `targetTags: ["water"]`, because the river's tags include `water`. "Use the bread on yourself" matches `targetTags: ["self"]`. That is how one mechanism covers "bucket + river", "shovel + ground", and "bread + self".

## Matching: `matchUseRule`

Rules are tried **in list order and the first that fits wins**, so put specific rules before general ones. A rule fits when every listed tag is present and every listed property has **exactly** the listed value. Exact means: a property that isn't set is not equal to `false`, and `true` is not `1`. There is no fuzzy matching.

Two more rules of thumb: a rule with conditions on the target (or an effect on it) needs a target, and an effect on the target needs one that can be changed; a rule that says nothing about a target fits whatever the target is.

## Doing it: `checkUse` and `execUse`

`checkUse(world, actorId, objectId, targetId?)` refuses when:

| Why | Code | Message |
|---|---|---|
| The actor is still busy | `busy` | "You are still busy with something else." |
| The object (or object target) isn't held or visible here | `not_here` | "The lantern isn't here." |
| The person used on isn't here | `not_present` | "That person isn't here." |
| No rule fits | `nothing_happens` | "Nothing happens." |

Otherwise `execUse` applies the rule, producing **in this order**:

1. a **`used`** event, whose `result` is the rule's message with the names filled in (`You unlock the reliquary with the chapel key.`);
2. one **`property_changed`** per property that actually changed (if the value was already that, nothing is emitted);
3. a **`consumed`** event if the rule uses the object up. The object's placement becomes `{ gone: true }`: it is still a known object, but it is nowhere, so nobody sees it, carries it, or counts it;
4. then the user's hunger and energy change (villagers only, kept in 0–100), and they are **busy** for the rule's minutes.

The rules live in the world (`WorldState.useRules`, copied in by `createWorld`) so `performAction` needs no extra argument.

## The starter rules (13)

| Rule | Does |
|---|---|
| `light-source-on` | A lantern or candle that isn't lit becomes lit ("You light the lantern.") |
| `light-source-off` | A lit one is snuffed out |
| `fill-vessel` | A dry bucket used at water (the river or well) becomes wet |
| `tie-rope` | The rope tied around a tieable thing: only a `used` event, no property change |
| `dig-farmland` | A shovel used at a farm reveals hidden things lying there |
| `dig-wilds` | The same at the forest edge |
| `rake-shallows` | The same at the river, which is how the child's lost ring is found |
| `cast-line` | A fishing rod used at water: only a `used` event |
| `unlock-container` | A key on a locked container unlocks it |
| `lock-container` | A key on an unlocked, closed container locks it |
| `open-container` | Using an unlocked, closed container opens it |
| `close-container` | Using an open container closes it |
| `eat-food` | Food used on yourself is eaten: it is used up and hunger drops by 40 |

### Worked example: opening the reliquary

The relic sits inside a locked, closed reliquary, so nobody can see or take it. With the real rules:

1. **Mara** (who holds the chapel key) uses the key on the reliquary. `unlock-container` fits (key tag, container tag, locked), so `locked` becomes `false`. Events: `used`, `property_changed`.
2. A minute later, **anyone** uses the reliquary itself. `open-container` fits (unlocked, closed), so `open` becomes `true`.
3. The relic is now visible in the chapel and can be picked up.

## Adding a rule

1. Add an entry to `starterUseRules` in [src/content/use-rules.ts](../../../src/content/use-rules.ts), in the right position (specific before general).
2. Only use tags that exist on some object or place, and properties from the vocabulary (the test checks both). If you truly need a new property, add it to the vocabulary and mention it in the tracker.
3. Add a scenario for it in [starter-use-rules.test.ts](../../../src/sim/starter-use-rules.test.ts); the test fails if any rule has no scenario.
4. Update this guide's table.

## Limits

- A rule shouldn't consume a container that has things inside it; they would be left inside something that is gone.
- If no rule fits, the answer is "Nothing happens." The referee (a later phase) may handle intents the rules don't cover.
