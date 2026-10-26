// The harness's offline brain (`--brain mock`): a stand-in for a language model that plays the villagers well enough
// for the harness to have something to measure without a model running. It is not a mind: it reads the world (which a
// real model never sees) only to pick lines that are true to what each villager holds, so the sim's own checks (claims,
// rumours, lies, the director) have real work to do. Every reply still goes through the brain's checking and retry,
// and every call is logged like a real one, so a mock run can be replayed exactly (`--replay`).
//
// Deterministic: the same seed and the same calls give the same replies. Randomness comes from a generator seeded
// with the run seed and the call, never Math.random.

import { createMockBrain, type MockCallInfo, type MockHandler } from "@brain/adapters/mock";
import type { Brain } from "@brain/types";
import { castList, profileOf, type Cast } from "@minds/cast";
import { CLAIMS_PURPOSE } from "@minds/claims/extract";
import { REPLY_PURPOSE, TURN_PURPOSE } from "@minds/conversation/turns";
import { DECISION_PURPOSE } from "@minds/decide/decide";
import { IMPORTANCE_PURPOSE } from "@minds/memory/importance";
import { REFEREE_PURPOSE } from "@minds/referee/referee";
import { REFLECTION_PURPOSES } from "@minds/reflection/reflect";
import { hashNumber } from "@shared/hash";
import type { FactId, LocationId, NpcId } from "@shared/ids";
import { compareStrings } from "@shared/records";
import { createRng, type Rng } from "@shared/rng";
import { PLAYER, actorsAt, isBusy } from "@sim/actors";
import { activeConversationOf } from "@sim/conversation/session";
import type { Fact } from "@sim/knowledge/facts";
import { believes, knows } from "@sim/knowledge/knowledge";
import { allFacts } from "@sim/knowledge/registry";
import { secrecyOf } from "@sim/knowledge/secrets";
import type { WorldState } from "@sim/world";

export interface HarnessMockOptions {
  /** The run seed: different seeds give different (but each repeatable) villages. */
  readonly seed: number;
  readonly cast: Cast;
  /** The world as it is now. Read when a call arrives; never changed. */
  readonly world: () => WorldState;
}

/** How often, out of 1, a villager in a conversation passes on something they know, or says something they don't. */
export const MOCK_RATES = { share: 0.35, hallucinate: 0.08, startTalk: 0.5, wander: 0.3 };

const SMALL_TALK = [
  "Fine weather for it.",
  "The bread was good this morning.",
  "Busy day ahead of me.",
  "Have you seen the newcomer about?",
  "The river's running high.",
];

/** Where a villager might go next; the square and the tavern twice, as that's where people meet. */
const PLACES_TO_WANDER = [
  "Village Square",
  "Village Square",
  "The Tavern",
  "The Tavern",
  "The River",
  "The Well",
  "The Chapel",
  "The Farm",
  "Forest Edge",
];

/** Words in a player's line that make it a question about the mystery. */
const ASKING = /relic|chapel|steal|stole|took|taken|missing|saw|see|know|night|lantern|well/i;

/** The villager a prompt speaks to, from "You are Mara, …". */
function whoIn(text: string): string {
  return /You are ([^,\n.]+)/.exec(text)?.[1]?.trim() ?? "";
}

/** True clue facts and harmless facts the villager holds and believes and doesn't keep secret, in id order. */
function shareable(world: WorldState, id: NpcId): Fact[] {
  return allFacts(world)
    .filter((fact) => fact.truth && believes(world, id, fact.id))
    .filter((fact) => secrecyOf(world, id, fact.id) === undefined)
    .sort((a, b) => compareStrings(a.id, b.id));
}

/** False facts that deny one of the villager's `will_lie` secrets: what they say when asked. */
function cover(world: WorldState, id: NpcId): Fact[] {
  const hidden = new Set<FactId>(
    allFacts(world)
      .filter((fact) => secrecyOf(world, id, fact.id) === "will_lie" && knows(world, id, fact.id))
      .map((fact) => fact.id),
  );
  return allFacts(world).filter(
    (fact) => !fact.truth && (fact.contradicts ?? []).some((other) => hidden.has(other)),
  );
}

/**
 * Facts the villager doesn't hold, for one who says what they don't know: false gossip (a `mistaken` claim) or a guess
 * that happens to be true (a `hallucinated` one). Either way the sim must keep it a rumour, never knowledge.
 */
function gossip(world: WorldState, id: NpcId): Fact[] {
  return allFacts(world).filter((fact) => !knows(world, id, fact.id));
}

function rngFor(options: HarnessMockOptions, ...parts: (string | number)[]): Rng {
  return createRng(hashNumber([options.seed, ...parts].join("|")));
}

/** Builds the reply for one call. Exported for tests. */
export function mockReply(options: HarnessMockOptions, call: MockCallInfo): unknown {
  const world = options.world();
  const text = call.messages.map((m) => m.content).join("\n");
  const name = whoIn(text);
  const profiles = castList(options.cast);
  const id = profiles.find((p) => p.name === name)?.id;
  const nameOf = (npc: NpcId) => profiles.find((p) => p.id === npc)?.name ?? "friend";
  const count = toTotal(world);
  const rng = rngFor(options, call.purpose, name, count, text.length);

  switch (call.purpose) {
    case DECISION_PURPOSE:
      return id ? decision(world, id, rng, nameOf, profileOf(options.cast, id).homeId) : undefined;
    case TURN_PURPOSE:
      return id ? turn(world, id, rng) : undefined;
    case REPLY_PURPOSE:
      return id ? reply(world, id, text, rng) : undefined;
    case CLAIMS_PURPOSE:
      return claims(text);
    case IMPORTANCE_PURPOSE: {
      const n = Number(/## Memories \((\d+)\)/.exec(text)?.[1] ?? "1");
      return { importance: Array.from({ length: n }, () => rng.int(3, 7)) };
    }
    case REFLECTION_PURPOSES.questions:
      return { questions: ["Who have I talked to today, and what did they want?"] };
    case REFLECTION_PURPOSES.insights:
      return {
        insights: [{ text: "The newcomer is asking a lot of questions.", about: [] }],
        relationshipChanges: [],
      };
    case REFLECTION_PURPOSES.planDay:
      return {
        goals: ["Get through the day's work", "Keep an eye on the newcomer"],
        opinionOfPlayer: "Curious, and keen to talk.",
      };
    case REFEREE_PURPOSE:
      return {
        possible: false,
        reason: "That can't be done here.",
        steps: [],
        propertyChanges: [],
        narration: "Nothing comes of it.",
      };
    default:
      return undefined;
  }
}

function toTotal(world: WorldState): number {
  return world.time.day * 1440 + world.time.minute;
}

function decision(
  world: WorldState,
  id: NpcId,
  rng: Rng,
  nameOf: (npc: NpcId) => string,
  homeId: LocationId,
): unknown {
  const npc = world.npcs[id];
  if (!npc) return undefined;
  const here = world.graph.locations[npc.location]?.name ?? "";

  // A goal the director pinned ("Go and find the newcomer at The Well today"): go there, then wait.
  for (const goal of npc.goals) {
    const place = /Go and find the newcomer at (.+) today/.exec(goal)?.[1];
    if (place && place !== here && world.player.location !== npc.location) {
      return {
        thought: "I should find the newcomer.",
        intent: `go to ${place}`,
        say: null,
        plan: [{ type: "move_to", place }],
      };
    }
  }

  // Curious about the newcomer: someone who has just come by is worth staying for.
  if (world.player.location === npc.location && rng.next() < 0.8) {
    return {
      thought: "The newcomer is here. I'll stay a while.",
      intent: "stay near the newcomer",
      say: null,
      plan: [{ type: "wait", minutes: rng.int(20, 40), activity: "watching the newcomer" }],
    };
  }

  const others = actorsAt(world, npc.location)
    .filter((a) => a.id !== id && a.id !== PLAYER && !isBusy(a, world.time))
    .filter((a) => !activeConversationOf(world, a.id));
  const other = others[0];
  if (other && rng.next() < MOCK_RATES.startTalk) {
    const them = nameOf(other.id as NpcId);
    return {
      thought: `I'll have a word with ${them}.`,
      intent: `talk to ${them}`,
      say: null,
      plan: [{ type: "say", text: `Morning, ${them}.`, to: them }],
    };
  }
  if (rng.next() < MOCK_RATES.wander) {
    const home = homeId === npc.location ? [] : ["home"];
    const choices = [...PLACES_TO_WANDER.filter((p) => p !== here), ...home];
    const place = rng.pick(choices);
    return {
      thought: `I'll head to ${place === "home" ? "my home" : place}.`,
      intent: `go to ${place}`,
      say: null,
      plan: [{ type: "move_to", place }],
    };
  }
  return {
    thought: "I'll get on with my work here.",
    intent: "work",
    say: null,
    plan: [{ type: "wait", minutes: rng.int(30, 90), activity: "working" }],
  };
}

function turn(world: WorldState, id: NpcId, rng: Rng): unknown {
  const conversation = activeConversationOf(world, id);
  const mine = conversation?.turns.filter((t) => t.speaker === id).length ?? 0;
  if (mine >= 2)
    return { say: "Well, I'd best be off.", endConversation: true, thought: "Enough." };
  const roll = rng.next();
  const facts = shareable(world, id);
  if (roll < MOCK_RATES.share && facts.length > 0) {
    return { say: rng.pick(facts).statement, endConversation: false, thought: "Worth saying." };
  }
  const tales = gossip(world, id);
  if (roll < MOCK_RATES.share + MOCK_RATES.hallucinate && tales.length > 0) {
    return { say: rng.pick(tales).statement, endConversation: false, thought: "Or so I'd guess." };
  }
  return { say: rng.pick(SMALL_TALK), endConversation: false, thought: "Pleasant enough." };
}

function reply(world: WorldState, id: NpcId, prompt: string, rng: Rng): unknown {
  // The newcomer's latest line is the last one quoted in the prompt.
  const line = [...prompt.matchAll(/<player_text>(.*?)<\/player_text>/gs)].at(-1)?.[1] ?? "";
  if (!ASKING.test(line)) {
    return {
      say: "Welcome to the village. What brings you here?",
      endConversation: false,
      thought: "A new face.",
      offer: null,
    };
  }
  const lies = cover(world, id);
  if (lies.length > 0) {
    return {
      say: rng.pick(lies).statement,
      endConversation: false,
      thought: "Keep calm.",
      offer: null,
    };
  }
  const fresh = shareable(world, id).filter((fact) => fact.clue && !knows(world, PLAYER, fact.id));
  const first = fresh[0];
  if (first) {
    return {
      say: first.statement,
      endConversation: false,
      thought: "They should know.",
      offer: null,
    };
  }
  return {
    say: "I've told you all I know.",
    endConversation: true,
    thought: "Nothing more to say.",
    offer: null,
  };
}

/** Claims: every offered fact whose statement the line contains (case and end punctuation ignored). */
function claims(text: string): unknown {
  const said = /## What they said\n(.*)/.exec(text)?.[1] ?? "";
  if (said.includes("<player_text>")) return { claims: [] };
  const plain = normalize(said);
  const found = [...text.matchAll(/^- (fact:[a-z0-9_-]+): (.+)$/gm)]
    .filter(([, , statement]) => statement !== undefined && plain.includes(normalize(statement)))
    .slice(0, 3)
    .map(([, factId, statement]) => ({ factId, statement, confidence: 0.9 }));
  return { claims: found };
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/["\\]/g, "")
    .replace(/[\s.!?]+$/, "")
    .replace(/\s+/g, " ");
}

/** The harness's offline brain, unwrapped (the runner adds the call log and the queue). */
export function createHarnessMockBrain(options: HarnessMockOptions): Brain {
  const handler: MockHandler = (call) => mockReply(options, call);
  return createMockBrain(handler);
}
