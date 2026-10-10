# The Decision Format

Covers: spec 093. File: [decide/schema.ts](../../src/minds/decide/schema.ts). Tests: [schema.test.ts](../../src/minds/decide/schema.test.ts). Last updated: 2026-10-10.

## What it is

The exact JSON a villager's mind must return. It is a Zod schema, `DecisionSchema`, used twice: it is sent to the model as JSON Schema (so the server can steer the model towards it), and it checks the reply that comes back ([asking a model](../04-brain/02-asking-a-model.md)).

```json
{
  "thought": "The bread should be ready by now.",
  "intent": "check on the bread",
  "say": "Morning, Tom!",
  "plan": [
    { "type": "move_to", "place": "the tavern" },
    { "type": "pick_up", "object": "loaf" }
  ]
}
```

| Field | Rule | Meaning |
|---|---|---|
| `thought` | 1–200 characters | What they privately think. Nobody else perceives it |
| `intent` | 1–200 characters | What they are trying to do now. Becomes `currentIntent` |
| `say` | text up to 280 characters, or `null` | Words said aloud right now. `null` is silence. It must be present |
| `plan` | at most 5 steps | The steps, in order |

## Names, not ids

A step mirrors one of the seven action primitives, but it uses **names** (`"the rope"`, `"Tom"`, `"the chapel"`) rather than ids (`obj:rope`, `npc:tom`, `loc:chapel`), because the model only ever sees names. [Name resolution](03-names-to-actions.md) turns them into ids afterwards.

| `type` | Fields (optional ones marked `?`) |
|---|---|
| `move_to` | `place` |
| `pick_up` | `object` |
| `drop` | `object`, `into?` (a container; left out means on the ground) |
| `give` | `object`, `to` |
| `say` | `text`, `to?` (left out means everyone here) |
| `use` | `object`, `on?` (another thing, a person, or yourself; left out means the place) |
| `wait` | `minutes` (1–240), `activity?` (what they do meanwhile, such as "fishing") |

Names are 1–60 characters. Unknown fields and unknown step types are rejected.

## Why it looks like this

- **Small and bounded**: every text has a length limit and the plan has at most five steps. Short replies are quicker and less likely to be cut off.
- **A proposal, not a command.** Nothing in a decision changes the world. It is mapped, checked, and then partly applied ([deciding and applying](04-deciding-and-applying.md)).
- **One step per primitive.** The model can intend anything, and a plan is how the body would do it. That is the "physics, not a menu" idea in the [architecture](../../context/architecture-context.md).
- **A union of seven shapes.** Each step type is its own object with its own required fields, which makes it clear to a model (and to the constrained decoding) what each step needs. If a real small model turns out to struggle with that, flattening it into one object with a `type` and optional fields is a contained change: only `map-plan.ts` reads steps.

The schema converts to JSON Schema without errors (a test checks this, and checks every step type is described). The inferred TypeScript types are `Decision` and `ProposedStep`.
