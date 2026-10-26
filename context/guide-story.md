# The Guide Story: How Each Part Builds on the Last

The guides in `guides/` explain each part of the code on its own. This file explains **how the parts build on each other**: for every guide, in reading order, what it **adds**, what it **builds on**, what it **changes** in parts that came before, and what it **leads to**. Read it top to bottom to follow the project growing one step at a time, or jump to one guide to see where it fits.

To read it with each guide open beside it, run `npm run guides` (a browser page, see [guides/dev-tools/guide-map.md](../guides/dev-tools/guide-map.md)).

**Keep it current.** Whenever a guide file is added, renamed or removed, or a change alters how parts fit together, update this file in the same change (the rule is in `code-standards.md` under "Guides"). A test (`tools/guide-map/story.test.ts`, part of `npm test`) fails if a guide file is missing here or an entry points to a file that does not exist.

The format is fixed so the page can read it: a `## ` heading per guide folder with a short paragraph, then a `### ` heading per guide (a link to the file, a colon, a title) with four bullet lines: `Adds`, `Builds on`, `Changes`, `Leads to`. `Builds on` lists links to other guides.

## At a glance

| After phase | The project can… |
|---|---|
| 02 World model | Hold a whole village in one value: places, paths, objects, villagers, time, events, what each villager sees. Nothing moves on its own yet. |
| 03 Actions | Let anyone walk, pick up, drop, give, say, use and wait, with every move checked and refused in plain words when it can't happen. |
| 04 Brain | Ask a language model a question and always get back checked data or a clear error, in turn, logged, and replayable. |
| 05 NPC decisions | Let a villager decide what to do: a model proposes a plan in words, code turns it into actions and keeps only what is possible. |
| 06 Referee | Settle odd ideas the rules have no answer for, with a rare, capped second model call whose answer code still checks. |
| 07 Memory | Let villagers remember what they saw, recall what matters before deciding, reflect each night, and feel things about each other. |
| 08 Knowledge | Keep the truth in code, check every claim a villager makes against what they know, and turn inventions into rumours, never clues. |
| 09 NPC conversations | Let villagers talk to each other in turns, remember a whole conversation once, and be overheard. |
| 10 Player in sim | Let the player act and talk like anyone else, with their words kept as speech and only real facts reaching their journal. |
| 11 Mystery | Play a real mystery, written as data: fixed events on set days, a director that helps a stuck player through the world, an accusation judged by code, and an ending. |

## 02-world-model: The board and the pieces

The first real code. It holds the village as plain data with rules around it, and has no language model and no screen. Everything after it takes a world and returns a new one, so this phase decides the shape of the whole project.

### [02-world-model/00-overview.md](../guides/02-world-model/00-overview.md): World model overview
- Adds: The picture of the phase: content (data) feeds `createWorld`, which makes one `WorldState`, and pure functions read it or return a new one.
- Builds on: [11-shared-helpers](../guides/02-world-model/11-shared-helpers.md)
- Changes: Nothing before it. This is where the simulation starts.
- Leads to: Every later phase, which adds fields to the world and functions around it.

### [02-world-model/01-core-ideas.md](../guides/02-world-model/01-core-ideas.md): The core ideas
- Adds: The methods used everywhere: pure functions, plain data, determinism (same seed, same result), one source of truth, Zod checks at the door, branded ids, `Result` instead of throwing, closed lists, rules in `src/sim` and data in `src/content`.
- Builds on: [11-shared-helpers](../guides/02-world-model/11-shared-helpers.md)
- Changes: Nothing yet; it sets the rules every later file follows.
- Leads to: Replays and tests later on: because the world is plain data changed only by pure functions, a run can be saved, compared and repeated exactly.

### [02-world-model/02-clock.md](../guides/02-world-model/02-clock.md): The clock
- Adds: Game time (`GameTime`: day and minute), turning it into one number, moving it forward, and parts of the day (dawn, morning, … night).
- Builds on: [01-core-ideas](../guides/02-world-model/01-core-ideas.md)
- Changes: Nothing before it. From here on, everything that happens has a game time, never the computer's clock.
- Leads to: Walking times, the tick, routines by part of the day, memory recency, the nightly reflection.

### [02-world-model/03-locations-and-pathing.md](../guides/02-world-model/03-locations-and-pathing.md): Places and routes
- Adds: Places joined by paths that take minutes to walk, the graph, and `findRoute` (the quickest way between two places). No coordinates: only "5 minutes from the square".
- Builds on: [02-clock](../guides/02-world-model/02-clock.md)
- Changes: Gives the clock's minutes a meaning in space.
- Leads to: Walking (`move_to` follows `findRoute`), who is "at the same place" for perception, speech and conversations.

### [02-world-model/04-objects-and-placement.md](../guides/02-world-model/04-objects-and-placement.md): Objects and where they are
- Adds: Objects as data with tags and a **closed list of properties** (`wet`, `lit`, `locked`…), and placement kept apart: on the ground at a place, held by someone, inside a container, or gone.
- Builds on: [03-locations-and-pathing](../guides/02-world-model/03-locations-and-pathing.md)
- Changes: Places now have things in them; "where is it?" has exactly one answer.
- Leads to: Picking up, dropping and giving (one placement entry changes), use rules matched on tags and properties, and the referee only allowed to change listed properties.

### [02-world-model/05-villagers.md](../guides/02-world-model/05-villagers.md): Villagers, the player, inventory
- Adds: `ActorState` (anyone who acts, including the player), `NpcState` (a villager's changing condition: energy, hunger, mood, thoughts, when to think next) and `NpcProfile` (fixed personality). Inventory is worked out from placements, not stored.
- Builds on: [04-objects-and-placement](../guides/02-world-model/04-objects-and-placement.md), [03-locations-and-pathing](../guides/02-world-model/03-locations-and-pathing.md)
- Changes: Places now have people; what someone carries comes from placement, so it can never disagree with it.
- Leads to: Actions (who does them), needs, the persona block of the prompt, and the player acting like anyone else (phase 10).

### [02-world-model/06-world-state.md](../guides/02-world-model/06-world-state.md): The world in one value
- Adds: `WorldState`, holding the clock, map, objects, placements, villagers, player, events and random-number position; `createWorld` to build one from content; snapshots to save and compare.
- Builds on: [02-clock](../guides/02-world-model/02-clock.md), [03-locations-and-pathing](../guides/02-world-model/03-locations-and-pathing.md), [04-objects-and-placement](../guides/02-world-model/04-objects-and-placement.md), [05-villagers](../guides/02-world-model/05-villagers.md)
- Changes: Ties the separate pieces into one value that functions take and return.
- Leads to: Every later phase adding a field to it: memories (07), facts and knowledge (08), conversations (09), the journal (10); and the worker (13), which builds its world with `startingWorld`.

### [02-world-model/07-events.md](../guides/02-world-model/07-events.md): Events and the log
- Adds: An event for every change ("Tom said X at the chapel at 06:05"), as a closed list of types, kept in a capped log with numbered ids.
- Builds on: [06-world-state](../guides/02-world-model/06-world-state.md)
- Changes: The world now keeps a history; nothing may change without saying so.
- Leads to: Perception (what was heard), memories (events become observations), transcripts, sentences (`describeEvent`), and later `claim_checked` and `conversation_*` events.

### [02-world-model/08-perception.md](../guides/02-world-model/08-perception.md): What a villager sees and hears
- Adds: `perceive` (who and what is here, what they carry, what they just heard, as data) and `renderPerception` (the same as short text).
- Builds on: [07-events](../guides/02-world-model/07-events.md), [05-villagers](../guides/02-world-model/05-villagers.md), [04-objects-and-placement](../guides/02-world-model/04-objects-and-placement.md)
- Changes: Turns the world into one villager's limited view. Whatever is not in it, the villager does not know.
- Leads to: The "What is around you" block of every decision prompt (phase 05).

### [02-world-model/09-time-and-thinking.md](../guides/02-world-model/09-time-and-thinking.md): The tick, who thinks, and the checker
- Adds: `tick` (move time forward and finish whatever is done), `dueThinkers` and `scheduleNextThink` (who should think now, and when next), and `checkInvariants` (catch impossible states).
- Builds on: [02-clock](../guides/02-world-model/02-clock.md), [06-world-state](../guides/02-world-model/06-world-state.md)
- Changes: The world can now move forward in time. It never calls a model: it only says who is due.
- Leads to: Walks finishing on the tick (03), plans running step by step (03), the mind loop asking the due villagers (05), reflections queued at night (07).

### [02-world-model/10-starter-content.md](../guides/02-world-model/10-starter-content.md): The actual village
- Adds: The phase 0 village as data: 10 places, 11 paths, 15 objects, 3 villagers (Mara, Tom, Elda), use rules, aliases and daily routines.
- Builds on: [03-locations-and-pathing](../guides/02-world-model/03-locations-and-pathing.md), [04-objects-and-placement](../guides/02-world-model/04-objects-and-placement.md), [05-villagers](../guides/02-world-model/05-villagers.md)
- Changes: Gives the empty schemas something to hold; adding content needs no new code.
- Leads to: Name resolution through aliases (05), routine hints in the prompt (05), starting relationships (07).

### [02-world-model/11-shared-helpers.md](../guides/02-world-model/11-shared-helpers.md): Shared helpers
- Adds: Ids with kind prefixes, `Result`, sorting helpers, the seeded random generator, text hashing, environment settings, the logger.
- Builds on: (nothing: `src/shared` imports from no other folder)
- Changes: Nothing; these tools are under everything else.
- Leads to: Every folder. New id kinds (`mem:`, `fact:`, `conv:`, `rumor:`) are added here as phases need them.

### [02-world-model/12-file-map-and-glossary.md](../guides/02-world-model/12-file-map-and-glossary.md): File map and glossary
- Adds: Every file of the phase in one table, and the words used across the guides.
- Builds on: [00-overview](../guides/02-world-model/00-overview.md)
- Changes: Nothing; a reference page, updated whenever a file moves.
- Leads to: Quick lookups while reading any later guide.

## 03-actions: Making things happen

The world model could hold a village but nothing could happen in it. This phase adds the only seven ways anything can change. Each one is checked, then carried out or refused in plain words, and leaves events. No model is involved yet. Later, a model's plan becomes these same actions, under the same rules.

### [03-actions/00-overview.md](../guides/03-actions/00-overview.md): Actions overview
- Adds: The pattern every action follows: a `check` that changes nothing, an `exec` that carries it out, and events for the result.
- Builds on: [06-world-state](../guides/02-world-model/06-world-state.md), [07-events](../guides/02-world-model/07-events.md)
- Changes: The world model's "board" now has legal moves.
- Leads to: Plans, and later the model's proposals, which are only ever turned into these actions.

### [03-actions/01-actions-and-rejections.md](../guides/03-actions/01-actions-and-rejections.md): The seven actions and refusals
- Adds: `ActionSchema`, the closed set of seven (walk, pick up, drop, give, say, use, wait), and refusal reasons each with a message ("The rope isn't here.").
- Builds on: [07-events](../guides/02-world-model/07-events.md)
- Changes: The world can now say no, and say why.
- Leads to: Pre-checking a model's plan (05), refusals remembered as memories (06, 07), the referee only asked when the rules can't answer (06).

### [03-actions/02-walking.md](../guides/03-actions/02-walking.md): Walking
- Adds: `move_to`: set off, be busy for the walking minutes, arrive. The location changes only on arrival.
- Builds on: [03-locations-and-pathing](../guides/02-world-model/03-locations-and-pathing.md), [09-time-and-thinking](../guides/02-world-model/09-time-and-thinking.md)
- Changes: The tick now finishes walks and adds `arrived` events; actors can be busy.
- Leads to: Villagers meeting at places, which starts conversations (09); the player walking away ending one (10).

### [03-actions/03-handling-things.md](../guides/03-actions/03-handling-things.md): Picking up, dropping, giving
- Adds: Moving objects between the ground, hands and containers, each a one-minute action that changes one placement entry.
- Builds on: [04-objects-and-placement](../guides/02-world-model/04-objects-and-placement.md), [05-villagers](../guides/02-world-model/05-villagers.md)
- Changes: Inventories update by themselves, because they are worked out from placements.
- Leads to: Gifts raising affection (07), seeing someone pick something up teaching a fact (08), a villager handing the player something (10).

### [03-actions/04-speaking-and-waiting.md](../guides/03-actions/04-speaking-and-waiting.md): Speaking and waiting
- Adds: `say` (up to 280 characters, heard by everyone present, optionally to one person) and `wait` with an activity name ("fishing", "sleeping").
- Builds on: [07-events](../guides/02-world-model/07-events.md), [08-perception](../guides/02-world-model/08-perception.md)
- Changes: Perception's "what you heard" now has content.
- Leads to: Sleep (a wait named sleeping restores energy), claim checks on every line (08), conversations starting when someone speaks *to* someone (09).

### [03-actions/05-using-things.md](../guides/03-actions/05-using-things.md): Using things
- Adds: `use`, driven by rules written as data: when an object like this is used on a target like that, these properties change.
- Builds on: [04-objects-and-placement](../guides/02-world-model/04-objects-and-placement.md), [10-starter-content](../guides/02-world-model/10-starter-content.md)
- Changes: Objects' properties can now change through play; new outcomes are new rules, not new code.
- Leads to: Eating (hunger), and the referee being asked when no rule matches a use (06).

### [03-actions/06-executor-and-plans.md](../guides/03-actions/06-executor-and-plans.md): One front door, plans, interruption
- Adds: `performAction` (the one entry point for any action, recording refusals as `action_rejected`), plans of up to five steps run one after another, and interruption (speech to someone breaks into their wait).
- Builds on: [01-actions-and-rejections](../guides/03-actions/01-actions-and-rejections.md), [09-time-and-thinking](../guides/02-world-model/09-time-and-thinking.md)
- Changes: The tick now starts the next step of each plan. Later phases hook into `performAction` too: it settles conversations (09).
- Leads to: A decision setting a plan (05), the player's commands going through the same door (10).

### [03-actions/07-needs-and-event-text.md](../guides/03-actions/07-needs-and-event-text.md): Needs, and events as sentences
- Adds: Energy and hunger changing with time (sleep restores energy), and `describeEvent`, which tells any event as a sentence.
- Builds on: [04-speaking-and-waiting](../guides/03-actions/04-speaking-and-waiting.md), [09-time-and-thinking](../guides/02-world-model/09-time-and-thinking.md)
- Changes: The tick now changes needs; every event can be read by people and, later, by models.
- Leads to: Feelings in the persona block ("a little tired"), sleeping at night (05), memory text (07), transcripts.

## 04-brain: Talking to a language model

A separate layer that asks a model a question and always gets back checked data or a clear error. It never decides what a villager does. It only delivers answers safely, so everything after it can rely on one simple call.

### [04-brain/00-overview.md](../guides/04-brain/00-overview.md): Brain overview
- Adds: The picture: a queue, a call log and an adapter behind one `think` call; model output is only ever data, never a change to the world.
- Builds on: [01-core-ideas](../guides/02-world-model/01-core-ideas.md)
- Changes: Nothing in the simulation; this is a new layer beside it.
- Leads to: Every model call from phase 05 on.

### [04-brain/01-the-brain-contract.md](../guides/04-brain/01-the-brain-contract.md): The brain contract
- Adds: `Brain.think(request)`: purpose, system text, messages, a schema and a priority in; a `Result` with checked data or a typed error out.
- Builds on: [11-shared-helpers](../guides/02-world-model/11-shared-helpers.md)
- Changes: Fixes one shape for "ask a model", so the game never depends on which model answers.
- Leads to: Mock, replay and Ollama brains all looking the same to the code that uses them.

### [04-brain/02-asking-a-model.md](../guides/04-brain/02-asking-a-model.md): One call, start to finish
- Adds: The schema turned into JSON Schema, the Ollama client, finding and checking the JSON in a reply, one retry showing the model its mistake, timeouts and cancelling.
- Builds on: [01-the-brain-contract](../guides/04-brain/01-the-brain-contract.md)
- Changes: Small models' format mistakes become a retry or an error value, never a crash.
- Leads to: Decision, referee, reflection, claim and conversation calls all using this path.

### [04-brain/03-mock-and-replay.md](../guides/04-brain/03-mock-and-replay.md): Brains that aren't a model
- Adds: The mock brain (scripted replies for tests), the replay brain (answers from a recorded log) and a pretend Ollama server.
- Builds on: [01-the-brain-contract](../guides/04-brain/01-the-brain-contract.md)
- Changes: Tests never need a real model.
- Leads to: Every later test, and replaying a whole run exactly.

### [04-brain/04-queue-and-logs.md](../guides/04-brain/04-queue-and-logs.md): The queue and the call log
- Adds: A priority queue (player, then near, then far, then background) and a log of every exchange.
- Builds on: [01-the-brain-contract](../guides/04-brain/01-the-brain-contract.md)
- Changes: Many callers can share one model without the player waiting behind villagers.
- Leads to: Background work (reflection, claim checks) at the lowest priority, and the player's replies at the highest (10).

### [04-brain/05-starting-up.md](../guides/04-brain/05-starting-up.md): Factory, health, warm-up, token budget
- Adds: `createBrain` from settings, a health check, warming up the model, and a token estimate.
- Builds on: [02-asking-a-model](../guides/04-brain/02-asking-a-model.md), [04-queue-and-logs](../guides/04-brain/04-queue-and-logs.md)
- Changes: One place builds the whole stack.
- Leads to: Prompt budgets that drop the least important blocks when a prompt is too long (05, 07, 09).

### [04-brain/06-embeddings.md](../guides/04-brain/06-embeddings.md): Embeddings
- Adds: Turning text into vectors that stand for meaning, comparing them, a mock embedder for tests, the Ollama embedder and a cache.
- Builds on: [01-the-brain-contract](../guides/04-brain/01-the-brain-contract.md), [04-queue-and-logs](../guides/04-brain/04-queue-and-logs.md)
- Changes: Nothing yet; the tools wait for memory.
- Leads to: Choosing the memories most relevant to a moment (07).

### [04-brain/07-trying-it-out.md](../guides/04-brain/07-trying-it-out.md): Trying it with Ollama
- Adds: Ollama that runs only while you use it, and `npm run brain:ping` / `embed:ping` to check a real model answers.
- Builds on: [05-starting-up](../guides/04-brain/05-starting-up.md), [06-embeddings](../guides/04-brain/06-embeddings.md)
- Changes: The first real model answers on this machine.
- Leads to: The referee eval (06) and the real-model runs of later phases.

## 05-npc-decisions: A villager decides

The world could act and the brain could ask. This phase joins them: a due villager gets a prompt built from what they can see and want, the model proposes a plan in words, and code turns the words into actions, keeping only what can really happen.

### [05-npc-decisions/00-overview.md](../guides/05-npc-decisions/00-overview.md): NPC decisions overview
- Adds: The flow for one villager, from "due to think" to a plan set in the world.
- Builds on: [09-time-and-thinking](../guides/02-world-model/09-time-and-thinking.md), [06-executor-and-plans](../guides/03-actions/06-executor-and-plans.md), [01-the-brain-contract](../guides/04-brain/01-the-brain-contract.md)
- Changes: The scheduler's "who is due" now gets an answer from a model.
- Leads to: The referee (06), memory in the prompt (07), knowledge in the prompt (08).

### [05-npc-decisions/01-the-decision.md](../guides/05-npc-decisions/01-the-decision.md): The decision format
- Adds: `DecisionSchema`: a thought, an intent, something to say, and up to five plan steps that name things in words, never ids.
- Builds on: [01-actions-and-rejections](../guides/03-actions/01-actions-and-rejections.md), [02-asking-a-model](../guides/04-brain/02-asking-a-model.md)
- Changes: The seven actions get a twin made of names, for the model to write.
- Leads to: Turning names into actions (03), and the same step shapes in the referee's answer (06).

### [05-npc-decisions/02-building-the-prompt.md](../guides/05-npc-decisions/02-building-the-prompt.md): Building the prompt
- Adds: The prompt as blocks (who you are, how the world works, what is around you, your goals and habit), a token budget, and `quotePlayerText` for anything the player typed.
- Builds on: [08-perception](../guides/02-world-model/08-perception.md), [07-needs-and-event-text](../guides/03-actions/07-needs-and-event-text.md), [10-starter-content](../guides/02-world-model/10-starter-content.md), [05-starting-up](../guides/04-brain/05-starting-up.md)
- Changes: Perception and needs now become words a model reads.
- Leads to: Later blocks slotting in: memories (07), feelings (07), what you know (08), and the turn and reply prompts (09, 10).

### [05-npc-decisions/03-names-to-actions.md](../guides/05-npc-decisions/03-names-to-actions.md): From names to actions
- Adds: Resolving names (exact, forgiving, aliases), mapping a plan to real actions, and pre-checking it on a throwaway copy of the world.
- Builds on: [10-starter-content](../guides/02-world-model/10-starter-content.md), [01-actions-and-rejections](../guides/03-actions/01-actions-and-rejections.md)
- Changes: The actions' `check` functions now also guard a model's plan before anything happens.
- Leads to: The referee being asked only about steps this cannot settle (06).

### [05-npc-decisions/04-deciding-and-applying.md](../guides/05-npc-decisions/04-deciding-and-applying.md): Deciding and applying
- Adds: `decide` (ask, changes nothing), `applyDecision` (keep the possible part of the plan, remember the thought and intent), a fallback when the model fails, sleep at night, and a repeat guard.
- Builds on: [03-names-to-actions](../guides/05-npc-decisions/03-names-to-actions.md), [06-executor-and-plans](../guides/03-actions/06-executor-and-plans.md)
- Changes: A villager's plan can now come from a model, and a failed call never stops the world.
- Leads to: The referee's verdict being applied in the same step (06).

### [05-npc-decisions/05-the-mind-loop.md](../guides/05-npc-decisions/05-the-mind-loop.md): The mind loop and transcripts
- Adds: `runMindStep`: everyone due is asked together, answers are applied in a fixed order (so runs repeat exactly), the thinking state, and readable decision transcripts.
- Builds on: [04-deciding-and-applying](../guides/05-npc-decisions/04-deciding-and-applying.md), [04-queue-and-logs](../guides/04-brain/04-queue-and-logs.md)
- Changes: The village now runs with minds in it.
- Leads to: Memories recorded every round (07), villagers in a conversation skipped (09), and `runMindStepOn`, the same round on a world that keeps moving, for the game's worker (13).

## 06-referee: Judging odd ideas

Most plans are settled by the rules. This phase handles the rest: a step the code can't understand, or a `use` with no rule. A rare, capped second model call judges it, and code still checks the answer before anything changes.

### [06-referee/00-overview.md](../guides/06-referee/00-overview.md): Referee overview
- Adds: The flow: when the rules can't settle a step, ask; check the verdict; apply only what is allowed.
- Builds on: [03-names-to-actions](../guides/05-npc-decisions/03-names-to-actions.md), [05-using-things](../guides/03-actions/05-using-things.md)
- Changes: Plans the rules couldn't judge no longer just stop.
- Leads to: The eval measuring a small model's judgement (04).

### [06-referee/01-when-to-ask.md](../guides/06-referee/01-when-to-ask.md): When to ask, and how often
- Adds: `refereeTrigger` (ask only for a step not understood or a use with no rule) and a daily limit of six calls per villager.
- Builds on: [03-names-to-actions](../guides/05-npc-decisions/03-names-to-actions.md)
- Changes: The world starts counting model calls per villager per day.
- Leads to: The referee call itself (02).

### [06-referee/02-asking-the-referee.md](../guides/06-referee/02-asking-the-referee.md): Asking the referee
- Adds: The verdict format (possible, reason, steps, property changes limited to the closed list, narration), the `referee@1` prompt, and the call.
- Builds on: [01-when-to-ask](../guides/06-referee/01-when-to-ask.md), [02-asking-a-model](../guides/04-brain/02-asking-a-model.md), [04-objects-and-placement](../guides/02-world-model/04-objects-and-placement.md)
- Changes: The closed property list now also limits what a model can propose.
- Leads to: Applying the verdict (03).

### [06-referee/03-applying-the-verdict.md](../guides/06-referee/03-applying-the-verdict.md): Applying the verdict
- Adds: Mapping and pre-checking the verdict's steps, a `narrated` event, property changes only on things within reach, and refusals remembered.
- Builds on: [02-asking-the-referee](../guides/06-referee/02-asking-the-referee.md), [04-deciding-and-applying](../guides/05-npc-decisions/04-deciding-and-applying.md)
- Changes: New events (`narrated`, `property_changed` from the referee); `applyDecision` takes the verdict.
- Leads to: Refused actions becoming memories (07).

### [06-referee/04-trying-it-out.md](../guides/06-referee/04-trying-it-out.md): The referee eval
- Adds: `npm run eval:referee`, 22 odd cases scored against a real model, and the first result (16 of 22 agreed).
- Builds on: [02-asking-the-referee](../guides/06-referee/02-asking-the-referee.md), [07-trying-it-out](../guides/04-brain/07-trying-it-out.md)
- Changes: The first measured result from a real model.
- Leads to: The run reports of the harness phase.

## 07-memory: Remembering, reflecting, and feelings

Until now a villager decided from what was in front of them. Now they remember what they saw, recall what matters before each decision, think over the day each night, and have feelings about each other and the player.

### [07-memory/00-overview.md](../guides/07-memory/00-overview.md): Memory overview
- Adds: The flow: events become memories, the best eight are recalled before a decision, and each night three background calls reflect.
- Builds on: [07-events](../guides/02-world-model/07-events.md), [05-the-mind-loop](../guides/05-npc-decisions/05-the-mind-loop.md), [06-embeddings](../guides/04-brain/06-embeddings.md)
- Changes: The world gains memories, reflection jobs and relationships.
- Leads to: Knowledge learned beside memories (08), conversation memories (09).

### [07-memory/01-memories-and-observations.md](../guides/07-memory/01-memories-and-observations.md): Memories and observations
- Adds: A memory record, events turned into memories in each witness's own words, repeats merged ("4 times"), a cheap importance score, and a cap of 400.
- Builds on: [07-events](../guides/02-world-model/07-events.md), [07-needs-and-event-text](../guides/03-actions/07-needs-and-event-text.md), [08-perception](../guides/02-world-model/08-perception.md)
- Changes: `WorldState` gains `memories`; the mind loop records observations every round.
- Leads to: Recall (02), and later facts learned by witnesses at the same moment (08).

### [07-memory/02-recall.md](../guides/07-memory/02-recall.md): Recall
- Adds: Scoring each memory by recency, importance and relevance, memory vectors kept outside the world, picking eight, and the "What you remember" block; the model can score importance too.
- Builds on: [01-memories-and-observations](../guides/07-memory/01-memories-and-observations.md), [06-embeddings](../guides/04-brain/06-embeddings.md), [02-building-the-prompt](../guides/05-npc-decisions/02-building-the-prompt.md)
- Changes: The decision prompt gains memories.
- Leads to: Reflection choosing memories per question (03), the turn prompt's memories about the others (09).

### [07-memory/03-reflection.md](../guides/07-memory/03-reflection.md): Reflection
- Adds: A nightly trigger, three background calls (questions, insights, tomorrow's plan), insights kept as memories, goals for the next day, pinned goals, and `runBackgroundWork`.
- Builds on: [02-recall](../guides/07-memory/02-recall.md), [07-needs-and-event-text](../guides/03-actions/07-needs-and-event-text.md), [04-queue-and-logs](../guides/04-brain/04-queue-and-logs.md)
- Changes: The tick now queues reflections; the goals block is now fed by reflection.
- Leads to: Claim checks joining the background work (08).

### [07-memory/04-relationships.md](../guides/07-memory/04-relationships.md): Relationships and the opinion of the player
- Adds: Trust and affection (−10 to 10) with a short note, fixed rules (a gift +2 affection, a lie found out −3 trust), nudges from reflection, the feelings block, and a one-line opinion of the player.
- Builds on: [03-reflection](../guides/07-memory/03-reflection.md), [03-handling-things](../guides/03-actions/03-handling-things.md)
- Changes: Giving now raises affection; the decision prompt gains feelings.
- Leads to: Lies costing trust when found out (08), whether a listener believes a claim (08).

## 08-knowledge: Facts, rumours and lies

A mystery needs a truth a model can't change. This phase keeps facts in code, records who knows what, and checks each line a villager says against what they really know, so anything invented becomes a rumour, never a clue.

### [08-knowledge/00-overview.md](../guides/08-knowledge/00-overview.md): Knowledge overview
- Adds: The flow from facts and witnesses, through checking claims, to rumours, lies and trust.
- Builds on: [04-speaking-and-waiting](../guides/03-actions/04-speaking-and-waiting.md), [01-memories-and-observations](../guides/07-memory/01-memories-and-observations.md), [04-relationships](../guides/07-memory/04-relationships.md)
- Changes: The world gains facts, knowledge, secrets, rumours, lies and claim counts.
- Leads to: Conversations whose lines are checked the same way (09), the player's journal (10), the mystery seed (11).

### [08-knowledge/01-facts-and-knowledge.md](../guides/08-knowledge/01-facts-and-knowledge.md): Facts and what a villager knows
- Adds: Facts (true or false sentences), the registry, the knowledge map (`learn`, `knows`), secrets, learning by seeing an event, and the "What you know" block with the grounding rule.
- Builds on: [07-events](../guides/02-world-model/07-events.md), [01-memories-and-observations](../guides/07-memory/01-memories-and-observations.md), [02-building-the-prompt](../guides/05-npc-decisions/02-building-the-prompt.md)
- Changes: `recordObservations` now also teaches facts to witnesses; the decision prompt gains what they know (`decision@5`).
- Leads to: Checking claims against the knowledge map (02).

### [08-knowledge/02-checking-claims.md](../guides/08-knowledge/02-checking-claims.md): Checking claims
- Adds: A keyword prefilter (questions dropped first), up to 15 candidate facts, the `claims@2` background call, a code check that the line's own words carry each match (`lineSupportsFact`, fact `cues`), judging each claim (valid, invented, lie, mistaken, unverified), rumours, facts passing to listeners, lies logged and found out, and claim marks in the transcript.
- Builds on: [01-facts-and-knowledge](../guides/08-knowledge/01-facts-and-knowledge.md), [04-speaking-and-waiting](../guides/03-actions/04-speaking-and-waiting.md), [03-reflection](../guides/07-memory/03-reflection.md), [04-relationships](../guides/07-memory/04-relationships.md)
- Changes: Background work now starts with claim checks; the "lie found out" trust rule is now reported.
- Leads to: Every conversation line checked (09), the player learning facts and hearing rumours (10), and `runClaimChecksOn`, safe to run twice at once on the worker's live world (13).

## 09-npc-conversations: Villagers talk to each other

Until now a villager said one line and moved on. This phase adds a real back-and-forth: a conversation starts when someone speaks to a free villager, turns are small model calls, every line is checked like any speech, and each person keeps one memory of the whole thing.

### [09-npc-conversations/00-overview.md](../guides/09-npc-conversations/00-overview.md): Conversations overview
- Adds: The flow from a line spoken *to* someone, through turns, to the end and one memory each.
- Builds on: [06-executor-and-plans](../guides/03-actions/06-executor-and-plans.md), [02-checking-claims](../guides/08-knowledge/02-checking-claims.md), [01-memories-and-observations](../guides/07-memory/01-memories-and-observations.md)
- Changes: The world gains conversations; villagers in one don't think or run plans.
- Leads to: The player talking to villagers through the same machinery (10).

### [09-npc-conversations/01-starting-and-ending.md](../guides/09-npc-conversations/01-starting-and-ending.md): Starting and ending
- Adds: A conversation as plain data, who could talk (encounters, a 3-hour cooldown per pair), how one starts or is joined, and every way one ends.
- Builds on: [04-speaking-and-waiting](../guides/03-actions/04-speaking-and-waiting.md), [02-walking](../guides/03-actions/02-walking.md), [06-executor-and-plans](../guides/03-actions/06-executor-and-plans.md), [09-time-and-thinking](../guides/02-world-model/09-time-and-thinking.md)
- Changes: `performAction` and `tick` now settle conversations; `dueThinkers` skips anyone talking; villagers gain `inConversation`.
- Leads to: Turns (02), and the player's conversations (10).

### [09-npc-conversations/02-turns-and-memories.md](../guides/09-npc-conversations/02-turns-and-memories.md): Turns, gossip, memories, overhearing
- Adds: The `turn@1` prompt, `runConversationStep`, something on each villager's mind to talk about, one memory per conversation, and one "Overheard …" memory for bystanders.
- Builds on: [01-starting-and-ending](../guides/09-npc-conversations/01-starting-and-ending.md), [02-recall](../guides/07-memory/02-recall.md), [01-facts-and-knowledge](../guides/08-knowledge/01-facts-and-knowledge.md), [02-checking-claims](../guides/08-knowledge/02-checking-claims.md)
- Changes: Memory no longer keeps every line for people in a conversation, only one summary; new lines are checked for claims straight away.
- Leads to: The reply prompt for the player (10), and `runConversationStepOn` every game minute in the worker (13).

## 10-player-in-sim: The player as an actor

The player gets no special powers. They act through the same seven actions, talk through the same conversations, and learn through the same knowledge map. Their words only ever reach a model as quoted speech, and only real facts can become clues in their journal.

### [10-player-in-sim/00-overview.md](../guides/10-player-in-sim/00-overview.md): Player overview
- Adds: The flow from a player command, through talking and the villager's reply, to what the player learns.
- Builds on: [05-villagers](../guides/02-world-model/05-villagers.md), [06-executor-and-plans](../guides/03-actions/06-executor-and-plans.md), [00-overview](../guides/09-npc-conversations/00-overview.md)
- Changes: The player, who existed since the world model, can now act, talk and learn.
- Leads to: The mystery (11) and, much later, the screen.

### [10-player-in-sim/01-commands-and-conversations.md](../guides/10-player-in-sim/01-commands-and-conversations.md): Commands and talking
- Adds: Player commands (the seven actions plus talk and accuse), starting a conversation, the player's line, the `reply@1` prompt at the highest priority, and offers (a villager handing something over).
- Builds on: [06-executor-and-plans](../guides/03-actions/06-executor-and-plans.md), [01-starting-and-ending](../guides/09-npc-conversations/01-starting-and-ending.md), [02-building-the-prompt](../guides/05-npc-decisions/02-building-the-prompt.md), [04-queue-and-logs](../guides/04-brain/04-queue-and-logs.md)
- Changes: The player's actions go through `performAction` like anyone's; `quotePlayerText` is now used for real.
- Leads to: What villagers remember and the player learns (02), and player commands sent as messages to the worker (13).

### [10-player-in-sim/02-what-the-player-learns.md](../guides/10-player-in-sim/02-what-the-player-learns.md): What the player learns
- Adds: Conversations with the player remembered as important (at least 6) with up to two quoted lines, the player as a listener who learns facts and hears rumours, and the journal.
- Builds on: [01-commands-and-conversations](../guides/10-player-in-sim/01-commands-and-conversations.md), [02-checking-claims](../guides/08-knowledge/02-checking-claims.md), [02-turns-and-memories](../guides/09-npc-conversations/02-turns-and-memories.md)
- Changes: `listenersAt` now includes the player; the model can't score a player conversation below 6.
- Leads to: Clues for the mystery (11) and the journal panel (24).

## 11-mystery: A mystery to solve

Everything so far was machinery. This phase gives it something to do: one data file defines the stolen relic, with a truth no model can change. Fixed events happen on their day, a director quietly helps a stuck player through the world, code judges the accusation, and the run ends with a summary.

### [11-mystery/00-overview.md](../guides/11-mystery/00-overview.md): Mystery overview
- Adds: The stolen relic, and the flow from applying the seed, through the timeline and the director, to the accusation and the ending.
- Builds on: [00-overview](../guides/08-knowledge/00-overview.md), [00-overview](../guides/10-player-in-sim/00-overview.md), [09-time-and-thinking](../guides/02-world-model/09-time-and-thinking.md)
- Changes: The world gains `mystery` and `outcome`; the tick runs the mystery each time it moves the clock.
- Leads to: The harness (12), which applies the seed to every run and reports progress and the outcome.

### [11-mystery/01-the-seed.md](../guides/11-mystery/01-the-seed.md): The seed
- Adds: The seed schema, `applyMysterySeed`, the stolen relic's facts, secrets, placements and pinned goals, the culprit's guilt note, and `checkSolvable`.
- Builds on: [01-facts-and-knowledge](../guides/08-knowledge/01-facts-and-knowledge.md), [06-world-state](../guides/02-world-model/06-world-state.md), [03-reflection](../guides/07-memory/03-reflection.md), [02-building-the-prompt](../guides/05-npc-decisions/02-building-the-prompt.md)
- Changes: Facts, secrets and starting knowledge now come from content; the persona block takes the mystery's note (`decision@6`, `turn@2`, `reply@2`); the invariant checker checks the mystery.
- Leads to: The timeline and director acting on the seed (02), and the accusation judged against its solution (03).

- Changes: A data-driven speech guard deflects will_lie facts until a day3+ evidence-backed direct question earns a possible confession; GPU quality checks remain explicitly deferred.

### [11-mystery/02-timeline-and-director.md](../guides/11-mystery/02-timeline-and-director.md): The timeline and the director
- Adds: The `scene` event (something nobody in the village did), timeline events on set days, the player's progress recorded daily, stall detection, and one nudge a day through the world.
- Builds on: [01-the-seed](../guides/11-mystery/01-the-seed.md), [07-events](../guides/02-world-model/07-events.md), [09-time-and-thinking](../guides/02-world-model/09-time-and-thinking.md), [03-reflection](../guides/07-memory/03-reflection.md)
- Changes: The tick now runs the timeline, records progress and runs the director; events gain `scene`, the only one with no actor; memory scores scenes higher.
- Leads to: The harness reporting nudges and progress per day (12).

### [11-mystery/03-accusation-and-ending.md](../guides/11-mystery/03-accusation-and-ending.md): The accusation and the ending
- Adds: Judging the accusation (solved, suspected, wrong), importance-9 memories and gossip, −4 trust for a wrong accusation, `world.outcome`, and the ending summary.
- Builds on: [01-commands-and-conversations](../guides/10-player-in-sim/01-commands-and-conversations.md), [01-the-seed](../guides/11-mystery/01-the-seed.md), [04-relationships](../guides/07-memory/04-relationships.md), [01-memories-and-observations](../guides/07-memory/01-memories-and-observations.md)
- Changes: `accuse` is now judged and can end the run; `dueThinkers` returns nobody once there is an outcome; a new refusal, `settled`.
- Leads to: The run report (12) and, later, the ending screen.

## 12-sim-harness: Running it for days

Until now each part was tried a step at a time. The harness runs the whole village in a terminal for as many days as you like, with any brain and any player, and measures what happens. It is how the project decides whether the villagers are good enough to build the game on.

### [12-sim-harness/00-overview.md](../guides/12-sim-harness/00-overview.md): Sim harness overview
- Adds: `npm run sim`, `sim:batch` and `sim:compare`, the loop that runs every part of the sim and the minds together, and what its first long batch found.
- Builds on: [00-overview](../guides/11-mystery/00-overview.md), [04-queue-and-logs](../guides/04-brain/04-queue-and-logs.md), [09-time-and-thinking](../guides/02-world-model/09-time-and-thinking.md)
- Changes: The demo is replaced; an overheard memory now moves to the end of the stream when a later line is heard, so memories stay in time order.
- Leads to: The phase 0 gate, then the worker bridge (13), which runs the same loop for the game on a real-time clock and reuses its `startingWorld`.

### [12-sim-harness/01-running-and-reading.md](../guides/12-sim-harness/01-running-and-reading.md): Running and reading a run
- Adds: The runner in 10-minute ticks, the options, the offline villagers, the coloured transcript, the day summary, the run folder and the report.
- Builds on: [00-overview](../guides/12-sim-harness/00-overview.md), [03-mock-and-replay](../guides/04-brain/03-mock-and-replay.md), [05-the-mind-loop](../guides/05-npc-decisions/05-the-mind-loop.md), [02-turns-and-memories](../guides/09-npc-conversations/02-turns-and-memories.md)
- Changes: Nothing in the game; every number is counted from the run's calls and events.
- Leads to: Replays and batches built on the run folder and the report (03).

### [12-sim-harness/02-the-player.md](../guides/12-sim-harness/02-the-player.md): The player in the harness
- Adds: Scripted players (timed commands, `visit`, the ask-everyone fixture) and interactive mode.
- Builds on: [01-commands-and-conversations](../guides/10-player-in-sim/01-commands-and-conversations.md), [03-accusation-and-ending](../guides/11-mystery/03-accusation-and-ending.md), [01-running-and-reading](../guides/12-sim-harness/01-running-and-reading.md)
- Changes: Nothing in the game; the player's commands go through the same front door as before.
- Leads to: `solvedByScriptDay` in the gate (03), and replaying a game someone played by hand.

### [12-sim-harness/03-replay-batch-compare.md](../guides/12-sim-harness/03-replay-batch-compare.md): Replays, batches and the gate
- Adds: `hashWorld`, replays checked by hash, batches over seeds, the phase 0 gate lines, comparisons, and the `harness-eval` skill.
- Builds on: [01-running-and-reading](../guides/12-sim-harness/01-running-and-reading.md), [02-the-player](../guides/12-sim-harness/02-the-player.md), [03-mock-and-replay](../guides/04-brain/03-mock-and-replay.md)
- Changes: The sim gains `src/sim/hash.ts`; the prompt-change routine now ends with a before/after comparison.
- Leads to: Every later prompt or mind change being measured, and the decision to start the game phases.

## 13-worker-bridge: Moving it off the main thread

The village leaves the terminal: the same loop runs in a browser worker on a real-time clock, and the main thread gets a small client to talk to it.

### [13-worker-bridge/00-overview.md](../guides/13-worker-bridge/00-overview.md): Worker bridge overview
- Adds: The sim worker, the messages both ways, the 4 Hz render snapshot, the event stream, `inspectNpc`, worker errors, the sim client, and the `web-workers` skill.
- Builds on: [00-overview](../guides/12-sim-harness/00-overview.md), [05-the-mind-loop](../guides/05-npc-decisions/05-the-mind-loop.md), [01-commands-and-conversations](../guides/10-player-in-sim/01-commands-and-conversations.md)
- Changes: The async minds steps gain live-world forms (`…On(ref)` with a `WorldRef`); claim checks become safe to run twice at once; the starter-world builder moves from `tools/` to `src/bridge/`.
- Leads to: the 3D game in Babylon.js on top of the client ([14](../guides/14-babylon-bootstrap/00-overview.md)), then the UI panels: the HUD, dialogue, and the Mind Inspector reading `inspectNpc`.

### [13-worker-bridge/01-worker-and-client.md](../guides/13-worker-bridge/01-worker-and-client.md): The worker and the client
- Adds: The protocol schemas, the worker host and its 100 ms loop with a speed setting, rounds of model work beside the clock, the snapshot and its size, event batches, the inspector query, error handling, `createSimClient`, and `npm run worker:page`.
- Builds on: [00-overview](../guides/13-worker-bridge/00-overview.md), [06-world-state](../guides/02-world-model/06-world-state.md), [07-events](../guides/02-world-model/07-events.md), [02-checking-claims](../guides/08-knowledge/02-checking-claims.md)
- Changes: Answers from the model now land on the world as it is when they arrive, not on a copy from before the call.
- Leads to: The game's world state starting the worker and receiving snapshots ([14](../guides/14-babylon-bootstrap/01-engine-states-and-assets.md)), and saves loaded through the worker (25).

## 14-babylon-bootstrap: A screen at last

The game gets a 3D engine and a page: it boots, loads its models with a bar, and starts the sim worker from the world state. Nothing from the simulation is drawn yet.

### [14-babylon-bootstrap/00-overview.md](../guides/14-babylon-bootstrap/00-overview.md): Babylon.js bootstrap overview
- Adds: Babylon.js 9.31.0, `startGame` (canvas, engine, one scene, render loop), the render config and graphics settings, the boot / loading / title / world states, the asset manifest and loader, the loading bar, the starter 3D packs, and the `babylonjs` and `asset-licensing` skills.
- Builds on: [00-overview](../guides/13-worker-bridge/00-overview.md), [01-worker-and-client](../guides/13-worker-bridge/01-worker-and-client.md)
- Changes: `src/main.ts` starts the game; Vite splits Babylon into its own chunks; the `src/sim` lint boundary forbids `@babylonjs/**` instead of Phaser.
- Leads to: the village scene from Blender with its named zones and the navmesh (15), then the player (16), villagers (17) and objects (18) drawn from snapshots.

### [14-babylon-bootstrap/01-engine-states-and-assets.md](../guides/14-babylon-bootstrap/01-engine-states-and-assets.md): The engine, the states and the assets
- Adds: `RENDER_CONFIG` and the Low / Medium / High `GRAPHICS_PRESETS` (render scale as hardware scaling), `GameContext` and `createStateMachine`, `MANIFEST` and `loadAssets` with errors naming key and url, `instantiateModel`, `createLoadingBar`, `WorldServices` holding the sim client, the dev Inspector on F8, and `testGame` on Babylon's `NullEngine`.
- Builds on: [00-overview](../guides/14-babylon-bootstrap/00-overview.md), [01-worker-and-client](../guides/13-worker-bridge/01-worker-and-client.md)
- Changes: The sim client finally has a caller in the game: the world state starts the worker and keeps its snapshots.
- Leads to: Drawing those snapshots on the village scene ([15](../guides/15-maps/00-overview.md)–18), lighting and post-processing behind the graphics settings (220), and the settings menu (26).

## 15-maps: A place for every place

The village gets a shape: one Blender-built scene where every sim location has an area, spots to stand, spots for things and a door, all found by name.

### [15-maps/00-overview.md](../guides/15-maps/00-overview.md): Village scene overview
- Adds: The `gltf-scenes` skill, the scene conventions (`ui-context.md` → Maps), the village built by a Blender script from the Kenney kits, `npm run map:build` and `map:check`.
- Builds on: [00-overview](../guides/14-babylon-bootstrap/00-overview.md), [01-engine-states-and-assets](../guides/14-babylon-bootstrap/01-engine-states-and-assets.md), [03-locations-and-pathing](../guides/02-world-model/03-locations-and-pathing.md)
- Changes: Nothing in the game yet; the sim stays without coordinates.
- Leads to: loading the village into the world state (219), its light and shadows (220), the navmesh (221), zones, spawns and object points read in code (222–225).

### [15-maps/01-the-village-scene.md](../guides/15-maps/01-the-village-scene.md): The village scene
- Adds: The node names the game reads and why, the layout of the ten places with paths along the content's edges, how the Blender script builds and recolours it, the optimiser order that keeps named nodes, and the checker (`readGlbJson`, `sceneNodes`, `checkScene`, `villageContent`).
- Builds on: [00-overview](../guides/15-maps/00-overview.md), [03-locations-and-pathing](../guides/02-world-model/03-locations-and-pathing.md), [04-objects-and-placement](../guides/02-world-model/04-objects-and-placement.md)
- Changes: The content's location edges now also decide where the scene's paths are.
- Leads to: Villagers walking to an anchor when the sim moves them (241, 243), objects shown in slots (252–255), the zone check as a test (223).

### [15-maps/02-the-village-in-the-game.md](../guides/15-maps/02-the-village-in-the-game.md): The village in the game
- Adds: The village in the manifest, the bundled meshopt decoder (`useBundledMeshoptDecoder`), `parseSceneName`, `addVillage` (markers by kind, volumes hidden, everything frozen, north measured through the loader's root), and the fixed overview camera (`overviewPlacement`, `createOverviewCamera`).
- Builds on: [01-the-village-scene](../guides/15-maps/01-the-village-scene.md), [01-engine-states-and-assets](../guides/14-babylon-bootstrap/01-engine-states-and-assets.md)
- Changes: The world state shows the village instead of the test crate, and its services carry the village's markers.
- Leads to: The sun, shadows and the look (220), the navmesh from the `nav:` and `block:` markers (221), zones, spawns and object points (222–225), and the following camera (226).

### [15-maps/03-light-and-the-look.md](../guides/15-maps/03-light-and-the-look.md): Light and the look
- Adds: The warm sun and sky-blue fill (`addLighting`, `sunDirection`), PCF shadows sized by quality with a hand-fitted shadow camera drawn once (`fitShadowFrustum`), the colour grade, bloom and tilt-shift pipeline with SSAO on High (`addLook`), the `ambientOcclusion` setting, PBR Neutral tone mapping, and `?perf` frame times.
- Builds on: [02-the-village-in-the-game](../guides/15-maps/02-the-village-in-the-game.md), [01-engine-states-and-assets](../guides/14-babylon-bootstrap/01-engine-states-and-assets.md)
- Changes: Tone mapping goes from ACES to PBR Neutral; the village's materials are frozen only after the lights (`freezeMaterials`); the graphics settings gain `ambientOcclusion`.
- Leads to: Water and wind with the grass layer (227), the sun moving with the clock (228), villagers' moving shadows (242), the settings menu (26) and performance work with the model running (28).

### [15-maps/04-places-and-walking.md](../guides/15-maps/04-places-and-walking.md): Places and walking

- Adds: Bundled Recast navigation, validated zones, snapped spawns and anchors, fixed object points and loose-object slots.
- Builds on: [02-the-village-in-the-game](../guides/15-maps/02-the-village-in-the-game.md), [04-edit-the-village](../guides/15b-map-editor/04-edit-the-village.md)
- Changes: WorldServices.places gives rendering a checked coordinate layer, without changing simulation rules.
- Leads to: The following camera (226) and player movement (229–236).

### [15-maps/05-camera-water-and-daylight.md](../guides/15-maps/05-camera-water-and-daylight.md): Camera, water and daylight

- Adds: Clamped three-step camera, live reduced motion, isolated wind/water/terrain materials, painted texture blends, curved thin-instanced grass, road and bank stones, an outer hill ring and clock lighting.
- Builds on: [04-places-and-walking](../guides/15-maps/04-places-and-walking.md), [03-light-and-the-look](../guides/15-maps/03-light-and-the-look.md)
- Changes: The world follows the player actor (229), falling back to the player start; focus follows zoom, and two lights follow worker time. The editor now shares the environment through reusable material refreshes and a decoration-only blocker sampler. Low skips meadow grass and terrain textures. Medium/High load 2K/4K maps respectively, with owned textures restored and disposed on exit.
- Leads to: Player models and movement (16), object-state glow (254) and performance with the model running (28).

## 16-player-movement: The player

The player walks with blended animation, stays on navigation, reports named zones and selects interaction targets.

### [16-player-movement/00-overview.md](../guides/16-player-movement/00-overview.md): The player in the village

- Adds: A manifest-loaded character, idle/walk blending, camera-relative keyboard input, local navigation, zone reports, interaction intents and a shared target marker. The reference-human iteration adds editable Blender sources, compatible detailed player/Tom exports and a four-character review page. The rendering follow-up adds a staged village view and separate new videos, preserving earlier footage.
- Builds on: [04-places-and-walking](../guides/15-maps/04-places-and-walking.md), [05-camera-water-and-daylight](../guides/15-maps/05-camera-water-and-daylight.md)
- Changes: WorldServices.player exposes the actor; the camera reads its position. The checked setPlayerLocation command updates the sim without NPC travel time. InputState separates sampling from movement and interaction.
- Leads to: [Villagers on screen](../guides/17-npc-rendering/00-overview.md) (237–251), object renderers (252 onward) and later action/UI routing. The text-focus hook of its keyboard input is fed by the overlay ([19](../guides/19-ui-foundation/00-overview.md)).

## 17-npc-rendering: The villagers

The villagers appear in the village: they walk where the sim sends them, arrive when it says, go indoors, and show what they think, say and do.

### [17-npc-rendering/00-overview.md](../guides/17-npc-rendering/00-overview.md): Villagers on screen

- Adds: One model per villager from a `look` on their profile (Tom now uses the reference-human workwear model), navmesh paths and a path cache, walks timed by a render-side game clock from `moved` / `arrived` events and snapshots, anchor assignment, doors and fading indoors, poses for talking and activities, and an HTML bubble layer with thinking and speech bubbles, a bubble queue, activity icons and name labels.
- Builds on: [16-player-movement/00-overview](../guides/16-player-movement/00-overview.md), [04-places-and-walking](../guides/15-maps/04-places-and-walking.md), [01-worker-and-client](../guides/13-worker-bridge/01-worker-and-client.md)
- Changes: Profiles gain an optional `look` (rendering only). The animator gains poses and a time scale; spawn points gain doors; `WorldServices` gains `villagers`, which registers villagers as interaction targets. `@babylonjs/addons` becomes a direct dependency. Speech gets 5–12 seconds per page, covered queues retain their reading time, and visible speakers finish their speech before fading indoors.
- Leads to: Object renderers (252 onward), the HUD and dialogue (phases 19–22), the Mind Inspector's thought bubbles (23) and performance with the model running (28).

## 15b-map-editor: The village you can edit

The village stops being one baked file and becomes data: a list of placed models and markers, a library of models with their sources, and an editor to change them (the editor itself comes from 220e).

### [15b-map-editor/00-overview.md](../guides/15b-map-editor/00-overview.md): The map editor: overview
- Adds: The map of the phase: the layout file, the model library, the art kit, and the village built from them; what each spec added and what is still to come.
- Builds on: [00-overview](../guides/15-maps/00-overview.md), [02-the-village-in-the-game](../guides/15-maps/02-the-village-in-the-game.md)
- Changes: Nothing by itself; it is the map of the phase.
- Leads to: [01-the-layout-village](../guides/15b-map-editor/01-the-layout-village.md)

### [15b-map-editor/01-the-layout-village.md](../guides/15b-map-editor/01-the-layout-village.md): The layout village
- Adds: The layout file (`parseLayout`, `serializeLayout`, `markerNodeName`), the model catalog and its checks (`parseCatalog`, `npm run art:build`, `npm run art:check`, the art kit in `tools/art/`), `createLayoutScene` (one template per model, one thin instance per item, materials shared by name, marker nodes), the two-pass loading (`readLayoutVillage`, `layoutModelManifest`), and the first layout (`npm run map:to-layout`).
- Builds on: [02-the-village-in-the-game](../guides/15-maps/02-the-village-in-the-game.md), [03-light-and-the-look](../guides/15-maps/03-light-and-the-look.md), [01-engine-states-and-assets](../guides/14-babylon-bootstrap/01-engine-states-and-assets.md)
- Changes: The game builds the village from `assets/maps/village.layout.json` and the models it names, not from `village.glb`; the manifest lists text assets; `VillageScene` gains `casters`; in a layout village north is +Z.
- Leads to: The map editor page and its tools (220e–220q), and the navmesh (221), which reads the same `nav:` and `block:` markers.

### [15b-map-editor/02-the-editor.md](../guides/15b-map-editor/02-the-editor.md): The editor
- Adds: Shared terrain/wind/water effects with texture-preserving refreshes, debounced decoration and an editor blocker-footprint sampler; `npm run editor`: the page (`EditorApp`), the command store (`changeCommand`, `applyPatch`, `mergeCommands`, `EditorStore`), the viewport on the game's own renderer, the trackpad / mouse camera, the dev-server file API (`resolveAllowed`), selecting (`SelectionView`, `expandTogether`), the outliner (`outlinerRows`) and inspector, the gizmos (`TransformTool`) and arranging (`align`, `distribute`, `yawTowards`, `jitter`, `minutesPerMetre`), copy / paste / groups (`copySelection`, `pasteChanges`, `groupChanges`), the library (`Placer`, `ThumbnailRenderer`, `forgetModel`), and importing (`licenceProblem`, `withCreditRow`, `npm run import:model`). Marker tools and Locations, shared live checks and Problems, linked prefabs and thumbnails, isolated draft play-tests, stats, screenshots and help.
- Builds on: [01-the-layout-village](../guides/15b-map-editor/01-the-layout-village.md), [03-light-and-the-look](../guides/15-maps/03-light-and-the-look.md)
- Changes: Layout groups gain `together` (move as one); the Vite dev server gains the editor's file API; `VillageScene` is built pickable in the editor.
- Leads to: [Painting the village](../guides/15b-map-editor/03-painting-the-village.md), [Edit the village](../guides/15b-map-editor/04-edit-the-village.md), navigation and player movement.


### [15b-map-editor/03-painting-the-village.md](../guides/15b-map-editor/03-painting-the-village.md): Painting the village

- Adds: Height and paint brushes, editable paths and water, bridges and compact scatter layers.
- Builds on: [02-the-editor](../guides/15b-map-editor/02-the-editor.md)
- Changes: Ground is data; the renderer carves features into a copy, and vegetation draws as thin instances.
- Leads to: Markers and live checks (220n–220o), navigation (221) and wind (227).


### [15b-map-editor/04-edit-the-village.md](../guides/15b-map-editor/04-edit-the-village.md): Edit the village

- Adds: A complete editing walkthrough, markers, live checks, linked prefabs, draft play-tests, stats, screenshots and help.
- Builds on: [02-the-editor](../guides/15b-map-editor/02-the-editor.md), [03-painting-the-village](../guides/15b-map-editor/03-painting-the-village.md)
- Changes: Scene conventions run in both editor and CLI; linked prefab definitions resolve before game model loading.
- Leads to: Navigation and player movement in 221–236, and measured performance budgets in phase 28.

## dev-tools: Tools for seeing it

Temporary developer tools, not the game. They help you watch the simulation, and read the guides, while there is no screen.

### [dev-tools/viewer.md](../guides/dev-tools/viewer.md): The dev viewer
- Adds: A browser page that draws the world and has buttons for time, actions and thinking (`npm run viewer`).
- Builds on: [06-world-state](../guides/02-world-model/06-world-state.md), [06-executor-and-plans](../guides/03-actions/06-executor-and-plans.md)
- Changes: Nothing in the game; it imports the sim directly and will be thrown away.
- Leads to: The real game screen, much later.

### [dev-tools/demo.md](../guides/dev-tools/demo.md): The demo script
- Adds: A terminal walkthrough of one scripted scenario in fifteen sections (`npm run demo`).
- Builds on: [06-world-state](../guides/02-world-model/06-world-state.md), [06-executor-and-plans](../guides/03-actions/06-executor-and-plans.md)
- Changes: Nothing in the game.
- Leads to: The sim harness (12), which replaces it.

### [dev-tools/guide-map.md](../guides/dev-tools/guide-map.md): The guide map
- Adds: A browser page (`npm run guides`) that shows this story beside every guide, with links to jump between them, and for each guide a basic visual village that runs the real code as it stood after that step, a code graph built from the source (files, functions, who calls whom), the types its files define beside real example values, an animation of the example (the village map beside the parts of the code), and a walkthrough with a short quiz.
- Builds on: [viewer](../guides/dev-tools/viewer.md)
- Changes: Nothing in the game; source links in the guides now open in VS Code.
- Leads to: Easier reading as more phases are added; every new guide gets a walkthrough and questions (a test checks).

## 18-object-rendering: Object rendering

### [18-object-rendering/00-overview.md](../guides/18-object-rendering/00-overview.md): Objects on screen
- Adds: Validated object model keys and reversible property looks, then world and held representations, icons and hover.
- Builds on: [17-npc-rendering/00-overview.md](../guides/17-npc-rendering/00-overview.md).
- Changes: Object content carries rendering metadata; simulation rules remain unchanged.
- Leads to: Inventory and interaction UI using the same models and icons, built on the overlay's foundation ([19](../guides/19-ui-foundation/00-overview.md)).

## 19-ui-foundation: The overlay's foundation

The HTML layer over the canvas gets its ground: a mount, the look (tokens, fonts, frame art, icons), a store, and a view of the sim. Then the small components every screen will be made of. No screen yet.

### [19-ui-foundation/00-overview.md](../guides/19-ui-foundation/00-overview.md): The overlay's foundation
- Adds: `mountUi` into `#ui` and the `GameUiLink` between the game and the overlay, the design tokens and `--ui-scale` (`uiScaleFor`), self-hosted Fredoka, Atkinson Hyperlegible and JetBrains Mono, our own SVG frames and the 47 recoloured game-icons.net icons (`tools/ui-art`), the frame classes with a plain fallback (`enableFrameArt`), the signal store (`createUiStore`), the sim feed and its hooks (`createSimFeed`, `useSnapshot`, `useSimEvents`, `useSend`), and the `preact` and `game-ui` skills.
- Builds on: [00-overview](../guides/13-worker-bridge/00-overview.md), [01-engine-states-and-assets](../guides/14-babylon-bootstrap/01-engine-states-and-assets.md), [00-overview](../guides/18-object-rendering/00-overview.md)
- Changes: `src/main.ts` mounts the overlay beside the game; the world state hands the overlay its sim client and asks it before reading movement keys (the text-focus stub from the player controls is now wired); the `src/ui` lint boundary now covers `.tsx`; the guide map's code graph reads `.tsx`.
- Leads to: The components ([01](../guides/19-ui-foundation/01-components-and-preview.md)), then the HUD (20), the inventory (21), dialogue (22), the Mind Inspector (23), the journal (24), saves (25) and settings (26), which set the text scale and reduced motion.

### [19-ui-foundation/01-components-and-preview.md](../guides/19-ui-foundation/01-components-and-preview.md): Components and the preview page
- Adds: Panel, Button, Modal, Tabs, Toast, TextInput, Tooltip, Chip, Slot and Icon, the keyboard rules as plain functions (`trapTarget`, `tabTarget`), and the dev preview page with a composed sample screen over the village.
- Builds on: [00-overview](../guides/19-ui-foundation/00-overview.md)
- Changes: Typing in a text field or having a modal open now keeps the player still.
- Leads to: Every later screen is built from these primitives and judged in the preview page first.

## 20-hud: The HUD

The first real screen on the overlay: what the player sees all the time.

### [20-hud/00-overview.md](../guides/20-hud/00-overview.md): The HUD
- Adds: The clock with a part-of-the-day icon, the place name from the `ready` message, speed buttons and a pause modal that pause and resume the worker, an action bar with E/T/G/I/J stubs, worker errors as toasts, and the model status dot: the brain queue's `unreachableStreak` and `lastSuccessAt`, the `modelStatus` message every 2 seconds, a health probe after 30 quiet seconds, and the rules in `assessModelStatus` and `shouldProbe`.
- Builds on: [00-overview](../guides/19-ui-foundation/00-overview.md), [01-components-and-preview](../guides/19-ui-foundation/01-components-and-preview.md), [01-worker-and-client](../guides/13-worker-bridge/01-worker-and-client.md)
- Changes: `setSimClient` also receives the `ready` message; the sim feed gains `setSpeed`, `pause`, `resume`, error toasts and a `modelStatus` signal; the worker protocol gains `modelStatus`; the worker host takes the brain's provider and queue stats; `QueueStats` gains two fields.
- Leads to: The inventory panel and item interactions (21), dialogue (22), the Mind Inspector (23) and the journal (24), which the action bar will open. The real action handlers replace the stubs; save and settings (25, 26) replace the other stubs.

## 21-inventory: The satchel and item transfers

### [21-inventory/00-overview.md](../guides/21-inventory/00-overview.md): The satchel and item transfers
- Adds: Six snapshot-driven slots, descriptions, pickup/drop/give and open-container placement.
- Builds on: [HUD](../guides/20-hud/00-overview.md), [player commands](../guides/10-player-in-sim/01-commands-and-conversations.md).
- Changes: Dialogue now builds on these transfers; ready-message item metadata and a main-thread interaction port connect existing world highlights to the overlay. The sim still owns every transfer.
- Leads to: Dialogue (22), built on the complete inventory controls.

## 22-dialogue: Talking to villagers

### [22-dialogue/00-overview.md](../guides/22-dialogue/00-overview.md): Talking to villagers
- Adds: Confirmed-session dialogue, progressive speech, player-safe suggestions, gifts, Accept/Decline offers, and an overheard log linked to minimal rumor details.
- Builds on: [Inventory](../guides/21-inventory/00-overview.md), [worker](../guides/13-worker-bridge/01-worker-and-client.md), [player conversations](../guides/10-player-in-sim/01-commands-and-conversations.md), [model calls](../guides/04-brain/02-asking-a-model.md).
- Changes: Reply-only streaming passes through the queue and call log; snapshots carry player-facing dialogue; sessions can hold a pending reply or deferred offer; reply@3 includes gift context and quick-replies@1 reads only player-visible information.
- Leads to: The Mind Inspector (23) and the full Journal (24), extending the minimal rumor destination without exposing hidden knowledge in dialogue.

## 23-mind-inspector: Looking inside a villager's mind

### [23-mind-inspector/00-overview.md](../guides/23-mind-inspector/00-overview.md): Looking inside a villager's mind
- Adds: A right-side mind panel with thoughts, plans, goals, needs, actual prompt memories and relationship phrases, plus inspector-only thought clouds.
- Builds on: [UI foundation](../guides/19-ui-foundation/00-overview.md), [dialogue](../guides/22-dialogue/00-overview.md).
- Changes: Ready metadata includes roles; the game passes selection through GameUiLink. The worker retains actual prompt memories and dev-only call observations separately from world state.
- Leads to: The player journal, persisted inspector access in settings, and a future read-minds item design.

## 24-journal: The player's investigation book

### [24-journal/00-overview.md](../guides/24-journal/00-overview.md): The player's investigation book
- Adds: A six-tab investigation book with verified clues, rumors, persistent meetings/visits, private notes, notifications, accusations and final ending.
- Builds on: [Dialogue](../guides/22-dialogue/00-overview.md), [Mind Inspector](../guides/23-mind-inspector/00-overview.md).
- Changes: The overheard log routes to the book; journal state retains meetings/visits; quick-replies@2 excludes private notes; snapshots carry entry counts and reveal ending truth only after a final outcome.
- Leads to: Saving/restoring the investigation (25), persisted settings (26) and the title/new-game flow (31).

## 25-save-load: Saving an investigation safely

### [25-save-load/00-overview.md](../guides/25-save-load/00-overview.md): Saving an investigation safely
- Adds: A versioned save envelope validating the complete world, RNG, optional cache and metadata, plus JSON round trips that preserve the world hash and a checked IndexedDB storage interface. Worker save points pause and apply earlier commands before serialization, with persistence committed on the main thread.
- Builds on: [The journal](../guides/24-journal/00-overview.md) and [the worker bridge](../guides/13-worker-bridge/00-overview.md).
- Changes: Persistence composes existing sim schemas and runs cross-record invariants before accepting external state.
- Slot picker: The pause menu opens a padded four-slot modal, showing checked metadata and committing saves before reporting success. Loads resynchronize and resume unfinished games.
- Recovery: Version migrations run before full validation. Damaged slots export unchanged or delete after confirmation. Manual slots import checked JSON without automatically loading it.
- Leads to: Persisted settings (26) and title-screen Continue (31).
- Autosave: The first tick crossing 06:00 writes auto without pausing play, including when high-speed ticks skip the exact minute.
- Restoration: A new worker generation isolates late model results, resets transient display state and synchronizes the scene to the saved world.

## 26-settings: Preferences outside the investigation

### [26-settings/00-overview.md](../guides/26-settings/00-overview.md): Preferences outside the investigation
- Adds: Validated, versioned browser settings with safe defaults and session-only operation when storage fails.
- Builds on: [UI foundation](../guides/19-ui-foundation/00-overview.md), [save/load](../guides/25-save-load/00-overview.md).
- Changes: Player preferences have their own signal store and localStorage key, separate from WorldState and IndexedDB save slots.
- Changes: A four-tab modal replaces pause-menu contents without releasing pause ownership. The title state exposes an overlay entry through a plain UI port.
- Changes: Model preferences travel through a checked configureBrain port. Backend replacement waits between jobs while the clock keeps ticking, and failure preserves the old runtime.
- Changes: Performance profiles configure worker decision costs live and select the renderer quality for the next village entry, preserving its resource lifecycle.
- Changes: GamePreferences reaches the renderer through its UI port, applying bubble reveal/reading settings live. Default speed and inspector access use existing game controls.
- Changes: Accessibility preferences reach both overlay and scene, including the separate bubble DOM and live motion callbacks.
- Changes: One validated binding map drives movement, HUD shortcuts/labels and the inspector shortcut, with conflict-safe capture and reset.
- Leads to: Safety preferences, audio volumes and the full title menu.

## 27-safety: Text boundaries around the village

### [27-safety/00-overview.md](../guides/27-safety/00-overview.md): Text boundaries around the village
- Adds: A project safety workflow and shared asynchronous filter/context/verdict contracts.
- Builds on: [Dialogue](../guides/22-dialogue/00-overview.md), [settings](../guides/26-settings/00-overview.md).
- Changes: Text safety has a dedicated boundary separate from model schemas and world rules.
- Changes: The worker and harness run a normalized local first pass before submitting player speech, with a safe production UI refusal.
- Changes: Complete NPC outputs are checked before application or publication, including reflection/suggestion paths. Reply chunks are buffered and unsafe inspector raw text is withheld.
- Changes: Optional model moderation checks player input and replies asynchronously, with pending/cancellation handling and no tick blocking. It is off unless configured.
- Changes: A shared short guardrail prefixes every character-generation prompt, with versioned snapshots and an explicitly measured mock comparison.
- Changes: A standalone twenty-case injection CLI checks the raw reply path, reports a heuristic pass rate and retains replies for manual review.
- Changes: Dialogue and overheard NPC lines carry a flag that opens an accessible local category/note form outside the conversation lifecycle.
- Changes: Reports commit to IndexedDB and export from Settings with real generation provenance; replay retains source call IDs and old saves accept absent provenance.
- Changes: Private typed filter events update per-category world counters and harness reports, without teaching rejected text to villagers.
- Changes: A persisted mild-language preference reaches all character builders through a checked worker port; both short guardrail variants retain existing restrictions.
- Changes: A disclosure draft describes implemented controls and known evaluation failures without implying platform approval or remote report review.
- Leads to: Distance priorities, call budgets and performance measurements.

## 28-performance: Keeping the nearby village responsive

### [28-performance/00-overview.md](../guides/28-performance/00-overview.md): Keeping the nearby village responsive
- Adds: Graph-derived near/far priorities for NPC model work.
- Builds on: [The queue](../guides/04-brain/04-queue-and-logs.md), [the worker bridge](../guides/13-worker-bridge/00-overview.md).
- Changes: Near decisions are submitted first, while answers remain applied in stable villager ID order; referee and NPC conversation calls carry distance priority too.
- Changes: Configured far decision intervals are three times the near base, including after plan completion, with game-time runtime maps and no delay to player replies.
- Changes: Actual far-queue pressure can route distant unpinned NPCs into checked waits and code-authored memories, with recorded admissions for exact replay.
- Changes: Static character prefixes precede changing context; worker warm-up and retained real-model repeat observations document both benefits and limits.
- Changes: Explicit per-provider capacities and matching owned-server parallel settings are checked independently, with retained two-request observations.
- Changes: Game-hour admission defers nonurgent work while preserving dialogue, claim checks and resumable reflection stages.
- Changes: Reflection and importance prefer midnight–05:00; daytime claims remain available and explicit sleep transitions can run pending heavy work.
- Changes: Real nearby decision waits temporarily halve effective speed; renderer timing and the HUD distinguish it from the chosen speed.
- Changes: A DEV-only F3 panel joins Babylon frame/draw/mesh counters with checked worker queue, latency, call-budget and fallback counters.
- Changes: Twenty fixed normal decision contexts compare request latency and schema validity, retaining retries/failures and separating those metrics from quality.
- Leads to: Audio, the full cast and the player-facing game flow.


## 29-audio: Sound belongs to one mixer

### [29-audio/00-overview.md](../guides/29-audio/00-overview.md): Sound belongs to one mixer
- Adds: One Web Audio owner and independent music/SFX/ambient gain buses.
- Builds on: [Settings](../guides/26-settings/00-overview.md), [the rendering states](../guides/14-babylon-bootstrap/00-overview.md).
- Changes: The Audio tab forwards checked persisted/live volumes through a UI port; gesture unlock and disposal stay outside the sim.
- Changes: Seven verified CC0 sources retain originals/licences/hashes, while twelve local playback derivatives have reproducible editing notes.
- Changes: Snapshot zones/time select three ambience layers, with cached decoding, two-second crossfades and late-result protection.
- Changes: Two music loops follow dawn/dusk with three-second crossfades on their own bus, sharing the world decode cache.
- Changes: A presentation cue port coalesces click/panel transitions, while established clue-count increases and deduplicated player pickups trigger effects.
- Changes: Distinct profile pitches drive short cues only as visible bubble characters appear, with per-villager rate limits and load resets.
- Changes: A persisted default-on focus setting mutes only the master on window blur or hidden tabs, restoring the chosen mix without pausing the village.
- Leads to: The full cast and player-facing game flow.


## 30-full-cast: More homes around the village

### [30-full-cast/00-overview.md](../guides/30-full-cast/00-overview.md): More homes around the village
- Adds: Six new data-defined places and their checked bidirectional paths.
- Builds on: [Locations](../guides/02-world-model/03-locations-and-pathing.md), the existing layout map pipeline.
- Changes: Full content composes the preserved starter locations into a connected sixteen-place graph.
- Changes: Six layout areas and their nav blockers/anchors activate the sixteen-place graph while preserving the starter cast and legacy map.
- Changes: Trade tools and all seven new profiles compose existing content without changing the starter cast. Pip's private sighting is reserved for the seed.
- Changes: Directed starting relationships add family ties, debts and disagreements without player entries.
- Changes: A composed relic seed adds private witnesses and false beliefs while preserving the original culprit and four required clues.
- Changes: Named timeline arrivals keep Lune off-map until Day2 and preserve optional save fields.
- Changes: Game/harness default to ten profiles, matching the full seed; explicit starter selection and saved-world casts preserve prior scenarios.
- Leads to: Deferred GPU evaluation and player-facing game flow.

Spec366 extends the full-cast overview with composed trade objects, checked use rules, fixed points/slots and original prop builds. The graph remains separate from art; subsequent profiles use these places and tools.

## 31-game-flow: Starting and leaving an investigation

### [31-game-flow/00-overview.md](../guides/31-game-flow/00-overview.md): Starting and leaving an investigation
- Adds: A static title with New Game, valid-save Continue, Settings and host-supplied desktop Quit.
- Builds on: [Save/load](../guides/25-save-load/00-overview.md), [Settings](../guides/26-settings/00-overview.md), the existing state machine and world lifecycle.
- Changes: The normal entry reaches a title before creating a worker, and saved-slot restoration runs after renderer listeners are installed.
- Changes: A shared seed picker confirms a visible random/editable seed before either New Game entry point starts the fixed mystery.
- Changes: Fresh runs pause for a skippable fixed-premise parchment intro; Continue does not repeat it.
- Changes: Optional hints use current bindings, match nearby activity and persist shown IDs without blocking play.
- Changes: Checked bed rest runs ordinary overnight work before morning; ordinary dawn also gets a skippable day card.
- Changes: Shared save-before-return confirmation awaits storage and disposes the worker. Source credits cover every retained pack/font.
- Leads to: The deferred external-GPU evaluations and the separately scheduled cloud-brain phase.

Game flow383 extends the same lifecycle with a checked bed interaction: presentation fades while ordinary worker stages and staged reflections continue, then the saved awake world receives a morning card.

Game flow384 adds ordinary dawn observation and a two-second skippable day card, sharing the completed-sleep presentation without repeating cards on save restoration.

Game flow385 adds shared save-before-return confirmation to the pause menu and ending, then uses world disposal to terminate the simulation worker.

Game flow386 finishes the lifecycle guide with title/pause credits generated from a coverage-checked list of all retained asset sources and font licenses.
