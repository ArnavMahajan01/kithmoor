// What the visual page shows for each guide: which parts of the village UI it switches on (`unlocks`), what that
// step improved (`helped`), what was still missing or limited after it (`notYet`), and what to click (`tryThis`).
// Parts unlock in story order, so stepping through the guides builds the UI up the way the code was built up.

/** One part of the visual village. Each is switched on by the guide that introduced it. */
export const FEATURES = [
  "clock",
  "map",
  "route",
  "objects",
  "villagers",
  "world",
  "events",
  "perception",
  "tick",
  "content",
  "ids",
  "actions",
  "walk",
  "handle",
  "speak",
  "use",
  "plans",
  "needs",
  "brainlog",
  "retry",
  "queue",
  "budget",
  "embed",
  "think",
  "prompt",
  "mapping",
  "fallback",
  "mindloop",
  "referee",
  "memories",
  "recall",
  "reflect",
  "relations",
  "facts",
  "claims",
  "talk",
  "turns",
  "player",
  "journal",
  "mystery",
  "director",
  "accuse",
  "settings",
  "safety",
] as const;

export type Feature = (typeof FEATURES)[number];

export interface Scene {
  readonly unlocks: readonly Feature[];
  readonly helped: readonly string[];
  readonly notYet: readonly string[];
  readonly tryThis: readonly string[];
}

const overview = (helped: string, notYet: string): Scene => ({
  unlocks: [],
  helped: [helped],
  notYet: [notYet],
  tryThis: [
    "The parts this phase adds are outlined in blue below. Step through its guides to switch them on one by one.",
  ],
});

/** Keyed by guide path relative to guides/. A test checks every guide in the story has one. */
export const SCENES: Readonly<Record<string, Scene>> = {
  // --- 02 world model ---------------------------------------------------------------------------------------------
  "02-world-model/00-overview.md": overview(
    "A village that can be held, saved and replayed as one plain value.",
    "Nothing moves: there are no actions, no minds and no screen.",
  ),
  "02-world-model/01-core-ideas.md": {
    unlocks: [],
    helped: [
      "Every later file follows the same few rules, so the code reads the same everywhere.",
      "Same seed and same inputs always give the same village, which is what makes the tests and replays possible.",
    ],
    notYet: ["Ideas only: there is nothing to see yet."],
    tryThis: ["Press Reset twice: the village always starts exactly the same (seed 42)."],
  },
  "02-world-model/02-clock.md": {
    unlocks: ["clock"],
    helped: [
      "Everything gets a game time, never the computer's clock, so runs repeat exactly.",
      "Parts of the day (dawn, morning, … night) give later code something to plan around.",
    ],
    notYet: ["Time can't move on its own yet: that is the tick, a few guides on."],
    tryThis: ["Look at the clock at the top: Day 1, 06:00, dawn."],
  },
  "02-world-model/03-locations-and-pathing.md": {
    unlocks: ["map", "route"],
    helped: [
      "The village has places joined by paths with walking minutes.",
      "findRoute gives the quickest way between any two places.",
    ],
    notYet: [
      "No coordinates: this map is a sketch drawn by the page; the sim only knows minutes.",
      "Nobody can walk yet.",
    ],
    tryThis: [
      "Click a place on the map, then another: the quickest route lights up with its minutes.",
    ],
  },
  "02-world-model/04-objects-and-placement.md": {
    unlocks: ["objects"],
    helped: [
      "Things exist, described by a closed list of properties, so a model can never invent one later.",
      "Where each thing is has exactly one answer: on the ground, held, inside a container, or gone.",
    ],
    notYet: ["Nobody can pick anything up yet."],
    tryThis: ["Click The Chapel: the relic is inside the reliquary, which is locked."],
  },
  "02-world-model/05-villagers.md": {
    unlocks: ["villagers"],
    helped: [
      "Villagers (and the player) exist, with a fixed personality kept apart from their changing condition.",
      "What someone carries is worked out from where things are, so it can't disagree.",
    ],
    notYet: ["They can't do anything, and the player can't act until phase 10."],
    tryThis: ["Click Mara's dot (M) to see her state on the right."],
  },
  "02-world-model/06-world-state.md": {
    unlocks: ["world"],
    helped: [
      "The whole village is one value: hand it to a function, get a new one back, save it, compare it.",
    ],
    notYet: [
      "Later phases keep adding fields to it (memories, facts, conversations, the journal).",
    ],
    tryThis: ["Look at the World state panel: every field and how much is in it."],
  },
  "02-world-model/07-events.md": {
    unlocks: ["events"],
    helped: ["Every change leaves an event, so what happened can be told, remembered and checked."],
    notYet: ["Nothing makes events yet, apart from the setup."],
    tryThis: ["Keep the Event log in view: it fills up as soon as actions exist."],
  },
  "02-world-model/08-perception.md": {
    unlocks: ["perception"],
    helped: [
      "Each villager sees only their own place: who is there, what is there, what they carry and what they heard.",
    ],
    notYet: ["No mind reads it yet: that is phase 05, where it becomes part of the prompt."],
    tryThis: ["Select a villager and read What they perceive."],
  },
  "02-world-model/09-time-and-thinking.md": {
    unlocks: ["tick"],
    helped: [
      "Time can move forward, and the world says who is due to think.",
      "A checker catches impossible states (two places at once, a missing object).",
    ],
    notYet: ["Being due does nothing yet: no mind answers until phase 05."],
    tryThis: ["Press +30 min and watch the clock and the Due list."],
  },
  "02-world-model/10-starter-content.md": {
    unlocks: ["content"],
    helped: [
      "A real village to work with, written as data: adding a place or object needs no code.",
    ],
    notYet: ["Routines are only hints; nobody follows them until a mind reads them."],
    tryThis: ["Select Tom: his habit for this part of the day shows under his state."],
  },
  "02-world-model/11-shared-helpers.md": {
    unlocks: ["ids"],
    helped: [
      "Typed ids mean a villager id can never be used as an object id by mistake.",
      "Results instead of exceptions make every refusal a value the code must handle.",
    ],
    notYet: ["Small tools, nothing new to see in the village."],
    tryThis: ["Select a villager: their ids now show beside the names."],
  },
  "02-world-model/12-file-map-and-glossary.md": {
    unlocks: [],
    helped: ["One table of every file and every term, for looking things up."],
    notYet: ["A reference page; nothing new to see."],
    tryThis: ["Use it alongside the Guide text tab whenever a name is unfamiliar."],
  },
  // --- 03 actions -------------------------------------------------------------------------------------------------
  "03-actions/00-overview.md": overview(
    "The village gets legal moves: seven actions, each checked and refused in plain words.",
    "Actions only happen when someone (a button here) asks; no mind chooses them yet.",
  ),
  "03-actions/01-actions-and-rejections.md": {
    unlocks: ["actions"],
    helped: [
      "A closed list of seven actions: anything else (fly, teleport) is impossible.",
      "When the world says no, it says why, in words a villager can remember.",
    ],
    notYet: ["Each action type switches on in its own guide next."],
    tryThis: ["The Do something panel appears; its actions switch on over the next guides."],
  },
  "03-actions/02-walking.md": {
    unlocks: ["walk"],
    helped: [
      "Walking takes real game minutes along the route; you arrive only when the walk is done.",
    ],
    notYet: ['Nobody is "half way": the dot stays at the start until arrival.'],
    tryThis: [
      "Select Mara, walk to The Chapel, then press +30 min: she set off at 06:00 and arrived at 06:05.",
    ],
  },
  "03-actions/03-handling-things.md": {
    unlocks: ["handle"],
    helped: [
      "Things move between the ground, hands and containers; inventories update by themselves.",
    ],
    notYet: ["Locked containers stay locked until using things (next guides)."],
    tryThis: [
      "Walk Mara to The Chapel, then Pick up the candle. Try the relic: it's inside a locked chest.",
    ],
  },
  "03-actions/04-speaking-and-waiting.md": {
    unlocks: ["speak"],
    helped: [
      "Speech is heard by everyone at the place, and only there.",
      'Waiting with a name ("fishing", "sleeping") says what someone is doing.',
    ],
    notYet: ["Nobody checks what is said yet (phase 08), and nobody answers (phase 09)."],
    tryThis: ["Say something as Mara, then read another villager's perception at the same place."],
  },
  "03-actions/05-using-things.md": {
    unlocks: ["use"],
    helped: ["Using things follows rules written as data: lighting, unlocking, eating."],
    notYet: [
      'A use with no matching rule just does nothing ("Nothing happens") until the referee (phase 06).',
    ],
    tryThis: ["At the chapel with the candle in hand, Use the candle."],
  },
  "03-actions/06-executor-and-plans.md": {
    unlocks: ["plans"],
    helped: [
      "One front door for every action, which also records refusals as events.",
      "Plans of up to five steps run one after another as time passes.",
    ],
    notYet: ["Plans come from buttons here; minds make them in phase 05."],
    tryThis: [
      "Try an action that will be refused and see the action_rejected line in the Event log.",
    ],
  },
  "03-actions/07-needs-and-event-text.md": {
    unlocks: ["needs"],
    helped: [
      "Energy falls and hunger rises with time; sleep restores energy.",
      "Every event can be read as a sentence.",
    ],
    notYet: ["Nothing bad happens at 0 or 100 yet."],
    tryThis: ["Press +60 min a few times and watch the energy and hunger bars."],
  },
  // --- 04 brain ---------------------------------------------------------------------------------------------------
  "04-brain/00-overview.md": overview(
    "A safe way to ask a language model anything: checked data or a clear error, never a crash.",
    "The brain decides nothing about villagers; it only delivers answers.",
  ),
  "04-brain/01-the-brain-contract.md": {
    unlocks: ["brainlog"],
    helped: [
      "One shape for every model question, so the game never depends on which model answers.",
    ],
    notYet: ["Here every answer is scripted (the mock brain), never a real model."],
    tryThis: ["The Brain calls panel will list every question asked from now on."],
  },
  "04-brain/02-asking-a-model.md": {
    unlocks: ["retry"],
    helped: [
      "A bad reply is shown back to the model once, with what was wrong; a second bad reply is an error value.",
    ],
    notYet: ["Small real models still get things wrong; checking only stops bad data getting in."],
    tryThis: [
      "Press Ask with a bad first reply and open the call: two replies, the second accepted.",
    ],
  },
  "04-brain/03-mock-and-replay.md": {
    unlocks: [],
    helped: [
      "Tests and this page run without any model: scripted replies go through the same checking.",
    ],
    notYet: ["Scripted answers show the rules, not how a real model behaves."],
    tryThis: ["Every call in the Brain calls panel is the mock brain."],
  },
  "04-brain/04-queue-and-logs.md": {
    unlocks: ["queue"],
    helped: [
      "One model, many callers: the player's questions go first, background work last.",
      "Every exchange is logged, so a run can be inspected or replayed.",
    ],
    notYet: ["Nothing is slow here, so the queue only matters with a real model."],
    tryThis: ["Press Run the queue demo: the player's call jumps ahead of the waiting villagers."],
  },
  "04-brain/05-starting-up.md": {
    unlocks: ["budget"],
    helped: [
      "One factory builds the brain from settings; prompts get a token estimate so they fit.",
    ],
    notYet: ["The estimate is rough (characters ÷ 4)."],
    tryThis: ["Once villagers think (phase 05), each call shows its prompt size."],
  },
  "04-brain/06-embeddings.md": {
    unlocks: ["embed"],
    helped: ['Text becomes vectors, so "how alike are these?" is a number.'],
    notYet: ["Here the mock embedder only matches shared words; a real one matches meaning."],
    tryThis: ["Type two sentences in Similarity and compare."],
  },
  "04-brain/07-trying-it-out.md": {
    unlocks: [],
    helped: ["A real model (Ollama) answered on this machine for the first time."],
    notYet: ["This page never uses a real model."],
    tryThis: ["Run npm run brain:ping in a terminal to ask the real one."],
  },
  // --- 05 decisions -----------------------------------------------------------------------------------------------
  "05-npc-decisions/00-overview.md": overview(
    "Villagers decide for themselves: a model proposes, code keeps only what can happen.",
    "They don't remember anything between decisions until phase 07.",
  ),
  "05-npc-decisions/01-the-decision.md": {
    unlocks: ["think"],
    helped: ["A decision is a thought, an intent, something to say and a short plan, in words."],
    notYet: ["Decisions here are scripted, taken in turn from a short list."],
    tryThis: ["Press Everyone due thinks, then open a decision call to see the JSON."],
  },
  "05-npc-decisions/02-building-the-prompt.md": {
    unlocks: ["prompt"],
    helped: [
      "The prompt is built from small blocks: who you are, the rules, what's around you, your goals.",
    ],
    notYet: ["No memories or knowledge in it yet (phases 07 and 08 add them)."],
    tryThis: ["Open a decision call and read the prompt the villager was given."],
  },
  "05-npc-decisions/03-names-to-actions.md": {
    unlocks: ["mapping"],
    helped: [
      'Words become things ("the pub" is The Tavern), and each step is tried on a copy of the world first.',
    ],
    notYet: ["A step the rules can't judge just stops the plan until the referee (phase 06)."],
    tryThis: [
      'Think a few times: "pick up rope" is refused when the rope isn\'t there (✗ in the log).',
    ],
  },
  "05-npc-decisions/04-deciding-and-applying.md": {
    unlocks: ["fallback"],
    helped: ["When the model fails, the villager does something simple and the world carries on."],
    notYet: ["The fallback is plain: wait, or sleep at night."],
    tryThis: ["Press Think with a broken model: two bad replies, then the fallback."],
  },
  "05-npc-decisions/05-the-mind-loop.md": {
    unlocks: ["mindloop"],
    helped: [
      "Everyone due is asked together, but answers apply in a fixed order, so runs repeat exactly.",
    ],
    notYet: ["Thinking happens when you press the button here; the game loop comes later."],
    tryThis: ["Press +30 min, then Everyone due thinks, a few times: the village starts to move."],
  },
  // --- 06 referee -------------------------------------------------------------------------------------------------
  "06-referee/00-overview.md": overview(
    "Odd ideas the rules can't judge get a rare, capped second opinion, still checked by code.",
    "A small model's judgement is often wrong (16 of 22 in the first eval).",
  ),
  "06-referee/01-when-to-ask.md": {
    unlocks: ["referee"],
    helped: [
      "The referee is asked only when the rules have no answer, and at most six times a day each.",
    ],
    notYet: ["Its judgement depends on the model; here it is scripted to say yes."],
    tryThis: [
      'Press Try an odd idea: "use rope on the river bed" isn\'t something the code knows.',
    ],
  },
  "06-referee/02-asking-the-referee.md": {
    unlocks: [],
    helped: [
      "The verdict can only change properties from the closed list, on things within reach.",
    ],
    notYet: ["It can't create or remove anything."],
    tryThis: ["Open the referee call to read its verdict JSON."],
  },
  "06-referee/03-applying-the-verdict.md": {
    unlocks: [],
    helped: [
      "The verdict's steps are checked like a plan before they are added; a narration line tells what happened.",
    ],
    notYet: ["A refused idea is remembered, but nothing else changes."],
    tryThis: ["After the odd idea, look for the narrated line in the Event log."],
  },
  "06-referee/04-trying-it-out.md": {
    unlocks: [],
    helped: ["A first real measurement: 16 of 22 odd cases judged as expected."],
    notYet: ["The real model never proposed property changes."],
    tryThis: ["Run npm run eval:referee in a terminal (needs Ollama)."],
  },
  // --- 07 memory --------------------------------------------------------------------------------------------------
  "07-memory/00-overview.md": overview(
    "Villagers remember, recall what matters, reflect at night, and have feelings.",
    "Recall here uses no vectors (relevance counts as 0.5), so recency and importance decide.",
  ),
  "07-memory/01-memories-and-observations.md": {
    unlocks: ["memories"],
    helped: ["What a villager sees becomes a memory in their own words; dull repeats merge."],
    notYet: ["Memories only matter once they're recalled into a prompt (next guide)."],
    tryThis: ["Let time pass and minds think, then read the selected villager's Memories."],
  },
  "07-memory/02-recall.md": {
    unlocks: ["recall"],
    helped: ["Before deciding, the eight memories that fit best go into the prompt."],
    notYet: ["Without real embeddings, relevance can't tell meaning apart."],
    tryThis: ['After a few rounds, open a decision call: find "What you remember" in the prompt.'],
  },
  "07-memory/03-reflection.md": {
    unlocks: ["reflect"],
    helped: ["Each night, three background calls turn the day into beliefs and tomorrow's goals."],
    notYet: ["Here the reflections are scripted and the same for everyone."],
    tryThis: ["Press Night: reflect. Then select a villager: their goals changed."],
  },
  "07-memory/04-relationships.md": {
    unlocks: ["relations"],
    helped: [
      "Trust and affection change with gifts, lies and reflection, and appear in the prompt.",
    ],
    notYet: ["Feelings don't change behaviour by themselves; a mind has to read them."],
    tryThis: ["Give someone an object and watch affection go up in Relationships."],
  },
  // --- 08 knowledge -----------------------------------------------------------------------------------------------
  "08-knowledge/00-overview.md": overview(
    "The truth lives in code; every claim is checked, and inventions become rumours, never clues.",
    "This page already uses the stolen relic's facts from phase 11.",
  ),
  "08-knowledge/01-facts-and-knowledge.md": {
    unlocks: ["facts"],
    helped: [
      "Facts are fixed sentences, and the game knows who holds each one.",
      "Seeing something happen teaches the fact behind it.",
    ],
    notYet: ["Nothing checks speech yet (next guide)."],
    tryThis: [
      "Look at Knowledge: Mara knows she took the relic, Tom saw a lantern, Elda knows about the argument.",
    ],
  },
  "08-knowledge/02-checking-claims.md": {
    unlocks: ["claims"],
    helped: [
      "Every line naming something a fact is about is checked: real facts spread, guesses become rumours, denials are logged as lies.",
    ],
    notYet: ["Here the claim matching is scripted by keyword; a real model does it in the game."],
    tryThis: [
      "Press Gather at the well, then Elda guesses, then Tom says what he saw, then Mara denies the relic. Watch who knows what, and the lie.",
    ],
  },
  // --- 09 conversations -------------------------------------------------------------------------------------------
  "09-npc-conversations/00-overview.md": overview(
    "Villagers talk to each other in turns and remember the whole conversation once.",
    "Lines here are scripted, and conversations start only when someone speaks to someone free.",
  ),
  "09-npc-conversations/01-starting-and-ending.md": {
    unlocks: ["talk"],
    helped: [
      "Speaking to a free villager starts a conversation; it ends when someone stops, leaves, or it goes quiet.",
    ],
    notYet: ["Turns come in the next guide; until then the conversation just waits."],
    tryThis: ["Press Gather at the well, then Mara talks to Tom."],
  },
  "09-npc-conversations/02-turns-and-memories.md": {
    unlocks: ["turns"],
    helped: [
      "Each turn is one small call; every line is checked for claims; each person keeps one memory.",
    ],
    notYet: ["No more than 8 lines between villagers."],
    tryThis: ["Press Next turn until it ends, then read Tom's Memories."],
  },
  // --- 10 player --------------------------------------------------------------------------------------------------
  "10-player-in-sim/00-overview.md": overview(
    "The player acts and talks like anyone else, with no special powers.",
    "There is no game screen yet: this page stands in for it.",
  ),
  "10-player-in-sim/01-commands-and-conversations.md": {
    unlocks: ["player"],
    helped: [
      "You can walk, take, give and talk; your words reach a model only as quoted speech.",
      "Villagers answer you first (highest priority), and may hand you things they really hold.",
    ],
    notYet: ["No safety filter on what you type yet (a later phase)."],
    tryThis: [
      'Gather at the river, select You, Talk to Tom, then type "Could I borrow your rod?".',
    ],
  },
  "10-player-in-sim/02-what-the-player-learns.md": {
    unlocks: ["journal"],
    helped: [
      "You learn facts and hear rumours like anyone; only real facts become clues in your journal.",
    ],
    notYet: ["The journal has no screen panel yet (phase 24)."],
    tryThis: [
      "Ask Tom what he saw: a clue in your Journal. Ask Mara: she denies it, and the lie is logged.",
    ],
  },
  // --- 11 mystery ----------------------------------------------------------------------------------------------
  "11-mystery/00-overview.md": overview(
    "A real mystery to solve: the truth in code, clues that can reach the player, and an ending.",
    "It runs on scripted answers: whether Mara holds out against a real model is for the harness to measure.",
  ),
  "11-mystery/01-the-seed.md": {
    unlocks: ["mystery"],
    helped: [
      "The whole mystery is one data file: facts, who knows and hides what, where the relic is, and the solution.",
      "A seed whose clues could never reach the player is refused before the game starts.",
    ],
    notYet: [
      "Nothing happens on its own yet: no timeline, no director, no way to end it (next guides).",
    ],
    tryThis: [
      "Read the mystery panel: you hold 0 of 4 needed facts. Click The Well: the relic is there, hidden.",
      "Gather at the well, select You, talk to Tom and ask what he saw: a needed clue.",
    ],
  },
  "11-mystery/02-timeline-and-director.md": {
    unlocks: ["director"],
    helped: [
      "Fixed events happen on their day: the bishop's agent arrives on day 3.",
      "When the player is stuck for two days, the director exposes one clue a day through the world, never through anyone's words.",
    ],
    notYet: ["Scenes happen at the tick's time, so a long time skip makes them late."],
    tryThis: [
      "Skip to day 3, 10:10: the timeline ticks off the agent's arrival. Only whoever was at the tavern saw it.",
      "Reset, then Let 2 days pass: the director nudges (a goal, or the stone at the well shifts).",
    ],
  },
  "11-mystery/03-accusation-and-ending.md": {
    unlocks: ["accuse"],
    helped: [
      "Code judges the accusation against the solution: solved, suspected or wrong.",
      "The run ends cleanly: nobody thinks any more, and a summary tells the truth and what you found.",
    ],
    notYet: ["No ending screen yet: the summary is text."],
    tryThis: [
      "Accuse Mara now: suspected (no evidence). Then accuse Tom: wrong, and read the ending.",
    ],
  },
  "12-sim-harness/00-overview.md": overview(
    "The whole village runs in a terminal, day after day, with a transcript, a summary each midnight, and a report of numbers.",
    "No screen: the harness is for measuring the villagers. The game's own loop comes with the worker bridge (13).",
  ),
  "13-worker-bridge/00-overview.md": overview(
    "The village runs in a browser worker on a real-time clock, and the main thread talks to it through a small, checked client.",
    "Still nothing on screen: the client is ready for the game, which starts drawing in phase 14.",
  ),
  "13-worker-bridge/01-worker-and-client.md": {
    unlocks: [],
    helped: [
      "Game time keeps moving while the model thinks; answers land on the world as it is when they arrive.",
      "Four small snapshots a second, every event in order, and any villager's mind on request.",
      "Errors are reported as messages and the loop keeps going.",
    ],
    notYet: [
      "Nothing draws yet, and loading a save waits for phase 25.",
      "The browser uses the mock brain unless the build is set up for Ollama.",
    ],
    tryThis: [
      "In a terminal: npm run worker:page. Open the browser console to see ready, snapshots and events.",
    ],
  },
  "14-babylon-bootstrap/00-overview.md": overview(
    "The game has a screen: a Babylon.js canvas that boots, loads its models with a loading bar, and starts the sim worker.",
    "At the end of this phase the world was a test crate on a sky-blue background; the village replaces it in spec 219.",
  ),
  "14-babylon-bootstrap/01-engine-states-and-assets.md": {
    unlocks: [],
    helped: [
      "One place for how the game renders, and every heavy effect behind a Low / Medium / High setting.",
      "Named states (boot, loading, title, world) that clean up after themselves.",
      "One asset list, loaded with a bar; a missing file names its key and url.",
      "The world state starts the sim worker and receives its snapshots.",
    ],
    notYet: [
      "Snapshots are kept but not drawn; the village scene comes in phase 15.",
      "The title screen is named but not in the flow.",
    ],
    tryThis: [
      "In a terminal: npm run dev, open the page, then add ?scale=0.25 to the address to see the render scale.",
      "In the game page press F8 for the Babylon Inspector.",
    ],
  },
  "15-maps/00-overview.md": overview(
    "Every place in the sim gets an area, spots to stand, spots for things and a door in one 3D village file, found by name.",
    "The game doesn't load the village yet (spec 219); the map view here is still the sim's own graph.",
  ),
  "15-maps/01-the-village-scene.md": {
    unlocks: [],
    helped: [
      "A Blender script builds the whole village from free kits, recoloured to the game's palette, the same every time.",
      "Paths run only along the sim's own location edges, so walking in 3D follows the same graph as travel times.",
      "A checker proves every location has its zone, anchors, slots and door before the game ever loads the file.",
    ],
    notYet: [
      "No navmesh or zone lookup in code yet (221, 222); the recolour is automatic, not hand-tuned.",
    ],
    tryThis: [
      "In a terminal: npm run map:check. Then open assets/maps/village.blend in Blender, or drop village.glb in the Babylon Sandbox.",
    ],
  },
  "15-maps/02-the-village-in-the-game.md": {
    unlocks: [],
    helped: [
      "The game shows the village: it loads with the bar, under a fixed camera looking north at the game's 50° angle.",
      "The village's named markers are read with a schema and handed on, by kind, to the specs that need them.",
      "Compressed models load from a decoder shipped with the game, not a CDN.",
    ],
    notYet: [
      "One sky light only: no sun or shadows (220). The camera doesn't follow anyone yet (226).",
    ],
    tryThis: ["In a terminal: npm run dev, and open the page. Press F8 for the Inspector."],
  },
  "15-maps/03-light-and-the-look.md": {
    unlocks: [],
    helped: [
      "A warm sun and a sky-blue fill: shadows are soft and cool, never black.",
      "A gentle colour grade, bloom on highlights, and a tilt-shift blur for the miniature look.",
      "Every effect follows the graphics settings: Low turns them all off.",
    ],
    notYet: ["The sun doesn't move with the clock yet (228); no grass layer or water (227)."],
    tryThis: [
      "npm run dev, then compare ?graphics=low, ?graphics=medium and ?graphics=high. Add &perf to log frame times.",
    ],
  },
  "15-maps/04-places-and-walking.md": {
    unlocks: [],
    helped: [
      "Walkable ground excludes blockers but keeps bridge decks.",
      "Zones, anchors and object slots are checked against content.",
    ],
    notYet: ["No visible actors or movement yet."],
    tryThis: ["Open /?navmesh or run the navigation and zone consistency tests."],
  },
  "15-maps/05-camera-water-and-daylight.md": {
    unlocks: [],
    helped: [
      "Three camera zoom steps stay inside the village.",
      "Water and plants move, while two lights follow the worker clock.",
    ],
    notYet: ["The camera follows the player start until phase 16."],
    tryThis: [
      "Open /tools/map-showcase/ for noon, dusk and night. Compare ?motion=reduced and ?grass=0.",
    ],
  },
  "16-player-movement/00-overview.md": {
    unlocks: [],
    helped: [
      "A player walks in camera axes on the navmesh with blended animation and synchronised zones.",
      "E/Space shares a target with the gold interaction marker.",
    ],
    notYet: [
      "Visible NPCs and loose objects follow in phases 17–18; interaction has no action or UI yet.",
    ],
    tryThis: [
      "Run npm run dev: move with WASD/arrows, approach a fixed object and press E/Space. The walkthrough shows the same input and selection code with schematic geometry.",
    ],
  },
  "17-npc-rendering/00-overview.md": {
    unlocks: [],
    helped: [
      "Mara, Tom and Elda each have their own model, walk round buildings where the sim sends them and arrive when it says.",
      "Villagers stand at their own anchors, go indoors through doors, and show thinking, speech, activity icons and name labels.",
      "Pausing stops every villager mid-step; a faster game makes every walk faster.",
    ],
    notYet: [
      "No crowd avoidance, emotes, fishing or sleeping clips, or interiors; with the browser's mock brain villagers stay at home.",
    ],
    tryThis: [
      "Run npm run dev with the Ollama brain and ?paths to watch villagers walk; the walkthrough runs the same timing, anchor and bubble code on a schematic village.",
    ],
  },
  "18-object-rendering/00-overview.md": {
    unlocks: [],
    helped: ["Objects now name models and reversible property effects in validated content."],
    notYet: ["Inventory panels and pickup commands belong to later UI phases."],
    tryThis: ["Read the walkthrough to validate the lantern's glow and reject malformed looks."],
  },
  "19-ui-foundation/00-overview.md": {
    unlocks: [],
    helped: [
      "The game has an HTML layer over the canvas that takes no clicks of its own, with one scale, one palette and one set of fonts.",
      "The overlay sees the village through a feed of snapshots and can send commands back.",
      "Typing in a text field or opening a modal keeps the player still.",
    ],
    notYet: [
      "No screens yet: the HUD, inventory, dialogue, journal and menus follow in phases 20 to 27, and the village map here has nothing to show for it.",
    ],
    tryThis: [
      "npm run dev: a small clock panel in the top left is the overlay reading the sim feed. npm run ui:preview shows every component.",
    ],
  },
  "25-save-load/00-overview.md": {
    unlocks: [],
    helped: ["A checked save envelope preserves the complete world and RNG."],
    notYet: ["Storage and worker loading follow in this phase."],
    tryThis: ["Run the walkthrough to see valid and rejected save envelopes."],
  },
  "24-journal/00-overview.md": {
    unlocks: [],
    helped: ["The player has a six-tab investigation book."],
    notYet: ["Saving the book is phase 25; the title menu is phase 31."],
    tryThis: ["Press J in the game and move between the tabs."],
  },
  "23-mind-inspector/00-overview.md": {
    unlocks: [],
    helped: ["Select a villager and toggle their mind panel with M."],
    notYet: ["The read-minds item remains a design question; item access is locked."],
    tryThis: ["In the game, click Tom and press M, or use the panel selector."],
  },
  "22-dialogue/00-overview.md": {
    unlocks: [],
    helped: ["The player types, reads streamed replies, gives items and decides on NPC offers."],
    notYet: [
      "The full journal and finished portraits come later; the guide uses scripted replies.",
    ],
    tryThis: [
      "Run the walkthrough to offer Tom's fishing rod and accept it through the simulation.",
    ],
  },
  "21-inventory/00-overview.md": {
    unlocks: [],
    helped: [
      "Six inventory slots now reflect the player's held items, with pickup, drop, give, container placement and rule-driven use.",
    ],
    notYet: [
      "There is no drag-and-drop, crafting menu or player model-referee fallback. The visual map here is schematic.",
    ],
    tryThis: [
      "Open the satchel with I. Select a bucket, choose Use, then the current river location. The walkthrough shows real pickup and drop commands.",
    ],
  },
  "20-hud/00-overview.md": {
    unlocks: [],
    helped: [
      "The game now shows a clock with the part of the day, the place name, speed buttons, a pause menu and an action bar over the village.",
      "A dot beside the speed buttons says whether the language model answers and how busy it is, from the brain queue and a tiny health probe.",
      "The worker's errors show as toasts.",
    ],
    notYet: [
      "The action bar and the Save, Load, Settings and Quit entries are stubs. The map here has nothing to show for the HUD, and the offline brain shows a grey dot.",
    ],
    tryThis: [
      "npm run dev with the Ollama brain (VITE_BRAIN_PROVIDER=ollama), then stop Ollama: the dot turns red. The walkthrough runs the same rules on a made-up server.",
    ],
  },
  "19-ui-foundation/01-components-and-preview.md": {
    unlocks: [],
    helped: [
      "Panel, Button, Modal, Tabs, Toast, TextInput, Tooltip, Chip, Slot and Icon, skinned with our own frames and icons.",
      "A preview page shows them all, and a composed screen over the village, before any screen is built on them.",
    ],
    notYet: ["Nothing uses them yet but the toast stack and the preview page."],
    tryThis: [
      "npm run ui:preview, then press Tab inside the modal and the arrow keys in the tab strip.",
    ],
  },
  "15b-map-editor/00-overview.md": {
    unlocks: [],
    helped: [
      "The village is data now: a list of placed models and markers you can read and diff.",
      "Every model has a catalog entry with its size, source and licence.",
    ],
    notYet: ["The editor page and its tools come in 220e–220q."],
    tryThis: ["Open assets/maps/village.layout.json: one placed model per line."],
  },
  "15b-map-editor/01-the-layout-village.md": {
    unlocks: [],
    helped: [
      "Every tree, wall and barrel of the village is its own item, so it can be moved alone.",
      "Each model is drawn once with thin instances, however many times it is placed.",
      "Three of the art kit's detailed homes stand where the old cottages were.",
    ],
    notYet: ["There is no editor yet (220e); the layout is changed by hand or by the converter."],
    tryThis: [
      "npm run art:build -- cottage-tom, then npm run art:check.",
      "npm run dev, and compare ?graphics=low, ?graphics=medium and ?graphics=high with &perf.",
    ],
  },
  "15b-map-editor/04-edit-the-village.md": {
    unlocks: [],
    helped: [
      "Place game markers, check content links, reuse linked prefabs, and play an unsaved draft.",
    ],
    notYet: ["Player walking and navigation are built in phases 15 and 16 after the editor."],
    tryThis: ["npm run editor: open Locations, Problems and Prefabs, then Play. Press ? for help."],
  },
  "15b-map-editor/03-painting-the-village.md": {
    unlocks: [],
    helped: [
      "Paint heights and terrain, draw paths and water, scatter thousands of plants with undo.",
    ],
    notYet: ["Wind and navigation follow in 227 and 221."],
    tryThis: ["npm run editor: B shapes ground, P draws a path, T paints scatter."],
  },
  "15b-map-editor/02-the-editor.md": {
    unlocks: [],
    helped: [
      "Move, turn, scale, copy, group and delete anything in the village, and undo any of it.",
      "Swap one house for another in the inspector: it keeps its place and turn.",
      "What you see in the editor is what the game shows: it uses the game's own renderer and look.",
    ],
    notYet: [
      "No painting of ground, paths or water yet (220k–220l), and markers are only edited in the inspector (220n).",
    ],
    tryThis: [
      "npm run editor. Click a house, press E and turn it; press ⌘Z.",
      "Select a fence piece and use Repeat… to make a row.",
    ],
  },
  "12-sim-harness/01-running-and-reading.md": {
    unlocks: [],
    helped: [
      "One command runs any number of days with any brain: npm run sim.",
      "Every run leaves a folder: each model call, each event, the transcript and a report.",
    ],
    notYet: [
      "The offline villagers only check the loop and the numbers; quality needs a real model.",
    ],
    tryThis: [
      "In a terminal: npm run sim -- --brain mock --days 2. Then open the run folder it names.",
    ],
  },
  "12-sim-harness/02-the-player.md": {
    unlocks: [],
    helped: [
      "The player can be a script of timed commands, so the same run can be repeated.",
      "Or you, typing commands on each game hour: npm run sim -- --interactive.",
    ],
    notYet: ["Scripts have no branching: a command runs at its time whatever happened."],
    tryThis: [
      "npm run sim -- --brain mock --days 5 --quiet --player-script tools/fixtures/player-ask-everyone.json",
    ],
  },
  "12-sim-harness/03-replay-batch-compare.md": {
    unlocks: [],
    helped: [
      "A replay runs a past run again from its own model replies and must end with the same world hash.",
      "Batches run many seeds and end with the phase 0 gate; compare shows what a change did.",
    ],
    notYet: ["The gate only counts on the dev model, and a 30-day batch takes hours."],
    tryThis: [
      "npm run sim:batch -- --seeds 1..10 --days 30 --brain mock, then npm run sim -- --replay <a run folder>.",
    ],
  },
  "26-settings/00-overview.md": {
    unlocks: ["settings"],
    helped: ["Checked browser preferences survive restarts and storage failures."],
    notYet: ["Cloud, safety preferences and audio controls follow their scheduled phases."],
    tryThis: [
      "Compare preset values, try the walkthrough key conflict, or open the live demo and choose Escape then Settings.",
    ],
  },
  "27-safety/00-overview.md": {
    unlocks: ["safety"],
    helped: ["Checked player/NPC text, shared guardrails, an injection eval and local line flags."],
    notYet: ["Reports stay in this browser until exported manually or browser data is cleared."],
    tryThis: ["Open the live demo, talk to a villager, then choose the flag beside their reply."],
  },
  "28-performance/00-overview.md": {
    unlocks: [],
    helped: [
      "Nearby NPCs receive priority; explicit capacity, game-hour allowances and night batches govern nonurgent work.",
    ],
    notYet: ["Audio, the full cast and player game flow follow in later phases."],
    tryThis: [
      "Press F3 in development for actual renderer and worker counters; use the walkthrough for queue admission.",
    ],
  },
  "29-audio/00-overview.md": {
    unlocks: [],
    helped: ["Music, effects and ambience use independent live volume preferences."],
    notYet: ["The full cast and player-facing game flow follow audio."],
    tryThis: ["Open Settings → Audio to change three volume levels and the focus-mute preference."],
  },
  "30-full-cast/00-overview.md": {
    unlocks: [],
    helped: [
      "Six new named places form a checked connected graph, with authored layout areas and fifteen trade props.",
    ],
    notYet: [
      "The game and harness now default to the full cast; GPU quality evaluation is deferred by the author.",
    ],
    tryThis: ["Use the walkthrough to inspect the market paths and a rejected self-edge."],
  },
  "31-game-flow/00-overview.md": {
    unlocks: [],
    helped: [
      "The title selects a run before a simulation worker starts; bed rest finishes overnight work, and confirmed return closes the worker.",
    ],
    notYet: ["Real-model quality evaluation remains deferred to the external GPU server."],
    tryThis: [
      "Choose a seed, read the premise, rest at night, then save and return; open Credits from title or pause.",
    ],
  },
  // --- dev tools --------------------------------------------------------------------------------------------------
  "dev-tools/viewer.md": {
    unlocks: [],
    helped: ["The first way to see the world: npm run viewer."],
    notYet: ["Temporary; the real game screen replaces it."],
    tryThis: ["Run npm run viewer for the older, bigger debugging page."],
  },
  "dev-tools/demo.md": {
    unlocks: [],
    helped: ["A terminal walkthrough of one scripted morning: npm run demo."],
    notYet: ["Replaced by the sim harness (npm run sim) in phase 12."],
    tryThis: ["Run npm run demo in a terminal."],
  },
  "dev-tools/guide-map.md": {
    unlocks: [],
    helped: [
      "This page: the story of the guides, this visual village, a code graph built from the source, an animation, and a walkthrough and quiz per guide.",
    ],
    notYet: ["It uses scripted answers only; it is a teaching aid, not the game."],
    tryThis: [
      "Pick any earlier guide on the left to see the village as it was then, or open its Code graph and Walkthrough tabs.",
    ],
  },
};

/** The features switched on after reading up to and including the step at `index` (in story order). O(steps). */
export function featuresUpTo(paths: readonly string[], index: number): Set<Feature> {
  const on = new Set<Feature>();
  for (const path of paths.slice(0, index + 1))
    for (const f of SCENES[path]?.unlocks ?? []) on.add(f);
  return on;
}
