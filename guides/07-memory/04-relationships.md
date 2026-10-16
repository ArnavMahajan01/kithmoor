# Relationships and the Opinion of the Player

Covers: specs 136–139. Last updated: 2026-10-16.

## The scores

`WorldState.relationships` holds, for every villager, how they feel about every other villager and the player ([relationships.ts](../../src/sim/relationships.ts)):

```
relationships["npc:tom"]["npc:elda"] = { trust: 2, affection: 3, note: "Pours a fair drink and always wants my news." }
```

`trust` and `affection` are whole numbers from −10 to 10. `note` is a short line in the villager's own words, at most 120 characters, and may be empty.

They start from content. A profile may list `relationships` by actor id. Anyone not listed starts neutral (0, 0, no note), and the player always starts as a stranger: "A stranger who has just arrived in the village." (`PLAYER_START_RELATIONSHIP`). The starter villagers have light starting feelings that follow their backstories ([content](../../src/content/npcs/)): Tom likes Elda, Mara finds Elda nosy, and so on. `createWorld` refuses a profile that names someone unknown, or themselves.

## What changes them

`adjustRelationship(world, npcId, target, { trust, affection, note })` adds the changes, rounds them, keeps them within −10 to 10, and replaces the note. On top of it there are fixed rules (`RELATIONSHIP_RULES`, spec 137):

| Rule | Change | Reported by |
|---|---|---|
| `gift` | +2 affection for the giver | `execGive`, whenever a villager is given something |
| `lied` | −3 trust | `discoverLies`, when a villager learns the truth after being lied to ([08-knowledge](../08-knowledge/02-checking-claims.md)) |
| `falsely_accused` | −4 trust | the player's `accuse`, when it is wrong: the accused trusts the player less ([11-mystery](../11-mystery/03-accusation-and-ending.md)) |
| `helped` | +1 trust, +1 affection | later phases (nothing reports it yet) |

The other way is **reflection**. The insights step may return up to 3 nudges, such as `{ "person": "Tom", "trust": -1, "note": "Watches the chapel too closely." }`. `applyReflection` resolves the name, adds up nudges for the same person ("Tom" and "the fisherman" count together), keeps each total within **±2**, so one model call can't swing a feeling far, and drops names it can't find with a warning.

The checker rejects a relationship from or to someone not in the world, with oneself, or with a score outside −10 to 10.

## In the decision prompt

`relationshipBlock(relationships, presentActorIds, names)` ([relationships.ts](../../src/minds/prompts/blocks/relationships.ts)) writes one line per person the villager can see, **in words only**:

```
## How you feel about the people here
- Tom: You trust them and you like them. Pours a fair drink.
- The newcomer: You do not trust them. An odd one, asking about the keys.
```

`feelingWords` turns scores into words: from 2 "you trust them" / "you like them", from 6 "completely" / "very fond", from −2 "you do not trust them" / "you dislike them", from −6 "at all" / "can't stand them". Between −1 and 1 there is no feeling to mention. Someone with no strong feeling and no note is left out. The block comes right after "What is around you" and is dropped after the memories when the prompt is over budget. Adding it made the prompt `decision@3`.

## The opinion of the player

The player is a relationship target from day 1, as a stranger. Each villager also keeps `NpcState.opinionOfPlayer`, one line (at most 160 characters) on what they make of the newcomer. It starts empty and is refreshed every night by the plan-day step ([03](03-reflection.md)). If that step fails, the villager's note on the player is used instead, so every villager has an opinion after their first night. Nothing shows it yet: the Mind Inspector (phase 23) will.
