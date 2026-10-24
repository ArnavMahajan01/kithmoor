import {
  locationId,
  type IdCounters,
  type LocationId,
  type NpcId,
  type ObjectId,
} from "@shared/ids";
import { createRng } from "@shared/rng";
import { IDLE_ACTIVITY, PLAYER, type ActorState } from "./actors";
import type { GameTime } from "./clock";
import type { WorldEvent } from "./events";
import {
  buildLocationGraph,
  type Location,
  type LocationEdge,
  type LocationGraph,
} from "./locations";
import type { UseRule } from "./actions/use-rules";
import type { ConversationCooldowns } from "./conversation/cooldown";
import type { Conversations } from "./conversation/types";
import { emptyJournal, type Journal } from "./player/journal";
import { emptyClaimCounts, type ClaimCounts } from "./knowledge/claim-category";
import type { Knowledge } from "./knowledge/knowledge";
import type { Lie } from "./knowledge/lies";
import type { Facts } from "./knowledge/registry";
import type { Rumor } from "./knowledge/rumors";
import type { Secrets } from "./knowledge/secrets";
import type { MemoryStreams } from "./memory/store";
import type { MysteryState, Outcome } from "./mystery/types";
import type { ReflectionJobs } from "./memory/reflection-jobs";
import { createNpcState, type NpcState } from "./npc-state";
import type { RefereeCalls } from "./referee-calls";
import { createRelationships, relationshipProblems, type Relationships } from "./relationships";
import type { NpcProfile } from "./npc-profile";
import type { WorldObject } from "./objects";
import { missingPlacements, validatePlacements, type Placements } from "./placement";

// The whole simulation in one value. Everything in it is plain JSON data (no classes, functions, Maps, or
// Sets), so a world can be copied, saved, and compared with deep equality. Functions in this folder take a
// world and return a new one; they never change the one they are given.

export interface WorldState {
  readonly time: GameTime;
  /** The locations and the connections between them. Locations live here once; there is no second copy. */
  readonly graph: LocationGraph;
  readonly objects: Readonly<Record<ObjectId, WorldObject>>;
  /** Where each object is. Inventories and container contents are derived from this, never stored. */
  readonly placements: Placements;
  readonly npcs: Readonly<Record<NpcId, NpcState>>;
  readonly player: ActorState;
  /** What using things does, in the order they are tried (see actions/use-rules.ts). Content, copied in at creation. */
  readonly useRules: readonly UseRule[];
  /** The most recent events, oldest first, capped by the event log (event-log.ts). */
  readonly events: readonly WorldEvent[];
  /** Last runtime id handed out per prefix (`nextId`). */
  readonly counters: IdCounters;
  /** How many times the referee was asked, per day and villager (referee-calls.ts). Empty until it is used. */
  readonly refereeCalls: RefereeCalls;
  /** What each villager remembers, oldest first (memory/store.ts). Empty until something is remembered. */
  readonly memories: MemoryStreams;
  /** Number of the last event turned into memories (`evt:12` is 12); 0 before any (memory/observe.ts). */
  readonly observedUpTo: number;
  /** Each villager's latest nightly reflection job (memory/reflection-jobs.ts). Empty until the first night. */
  readonly reflections: ReflectionJobs;
  /** How each villager feels about every other villager and the player (relationships.ts). */
  readonly relationships: Relationships;
  /** Every fact, by id (knowledge/registry.ts). Added once, never removed. */
  readonly facts: Facts;
  /** Which facts each actor holds, with when, from whom, and whether they believe it (knowledge/knowledge.ts). */
  readonly knowledge: Knowledge;
  /** The facts each villager wants to hide, and how (knowledge/secrets.ts). */
  readonly secrets: Secrets;
  /** Things said that the speaker did not hold, oldest first (knowledge/rumors.ts). Never knowledge. */
  readonly rumors: readonly Rumor[];
  /** Every lie told, one per listener, oldest first (knowledge/lies.ts). */
  readonly lies: readonly Lie[];
  /** How many checked claims fell into each category (knowledge/claims.ts). */
  readonly claimCounts: ClaimCounts;
  /** Number of the last event whose speech was checked for claims; 0 before any (minds/claims). */
  readonly claimsCheckedUpTo: number;
  /** Every conversation, active and ended, by id (conversation/types.ts). */
  readonly conversations: Conversations;
  /** When each pair of villagers last finished a conversation (conversation/cooldown.ts). */
  readonly conversationCooldowns: ConversationCooldowns;
  /** The player's clues, heard rumors, and notes (player/journal.ts). */
  readonly journal: Journal;
  /** The mystery being played (mystery/types.ts), or null before a seed is applied (`applyMysterySeed`). */
  readonly mystery: MysteryState | null;
  /** How the run ended (spec 183), or null while it goes on. Once set, nobody is asked to think again. */
  readonly outcome: Outcome | null;
  /** Internal state of the seeded RNG; `restoreRng` continues the same sequence from it. */
  readonly rngState: readonly number[];
}

/** A new game starts at Day 1, 06:00. */
export const START_TIME: GameTime = { day: 1, minute: 6 * 60 };

/** Where the player arrives unless the input says otherwise. */
export const PLAYER_START: LocationId = locationId("loc:square");

export interface CreateWorldInput {
  readonly seed: number;
  readonly locations: readonly Location[];
  readonly edges: readonly LocationEdge[];
  readonly objects: readonly WorldObject[];
  readonly placements: Placements;
  readonly npcs: readonly NpcProfile[];
  /** What using things does; none by default, so `use` always does nothing. */
  readonly useRules?: readonly UseRule[];
  readonly playerStart?: LocationId;
}

/**
 * Builds a starting world from content data and a seed: time at Day 1 06:00, every villager at home and due
 * to think, the player at the square, id counters at zero, and the RNG state taken from the seed.
 * Throws one error listing every problem if the content is inconsistent, because that is a bug in the data,
 * not something to recover from at runtime. The result shares no objects with the input.
 * Time O(L + E log E + N + P log P + V), space O(size of the world).
 */
export function createWorld(input: CreateWorldInput): WorldState {
  const problems: string[] = [];
  if (!Number.isInteger(input.seed)) problems.push(`seed must be an integer, got ${input.seed}`);

  const graph = buildLocationGraph(input.locations, input.edges);
  if (!graph.ok) problems.push(...graph.error);

  const objects: Record<ObjectId, WorldObject> = {};
  for (const object of input.objects) {
    if (objects[object.id]) problems.push(`duplicate object ${object.id}`);
    else objects[object.id] = object;
  }

  const npcs: Record<NpcId, NpcState> = {};
  for (const profile of input.npcs) {
    if (npcs[profile.id]) {
      problems.push(`duplicate npc ${profile.id}`);
      continue;
    }
    npcs[profile.id] = createNpcState(profile, START_TIME);
    if (graph.ok && !graph.value.locations[profile.homeId]) {
      problems.push(`${profile.id} has unknown home ${profile.homeId}`);
    }
  }

  problems.push(...relationshipProblems(input.npcs));

  const playerLocation = input.playerStart ?? PLAYER_START;
  if (graph.ok) {
    if (!graph.value.locations[playerLocation]) {
      problems.push(`the player's start ${playerLocation} is not a known location`);
    }
    const placed = validatePlacements(objects, input.placements, {
      locations: graph.value.locations,
      npcs,
    });
    if (!placed.ok) problems.push(...placed.error);
  }
  problems.push(...missingPlacements(objects, input.placements));

  const ruleIds = new Set<string>();
  for (const rule of input.useRules ?? []) {
    if (ruleIds.has(rule.id)) problems.push(`duplicate use rule ${rule.id}`);
    ruleIds.add(rule.id);
  }

  if (!graph.ok || problems.length > 0) {
    throw new Error(
      `Cannot create world:\n${problems.map((problem) => `  - ${problem}`).join("\n")}`,
    );
  }

  const world: WorldState = {
    time: START_TIME,
    graph: graph.value,
    objects,
    placements: input.placements,
    npcs,
    player: {
      id: PLAYER,
      location: playerLocation,
      activity: IDLE_ACTIVITY,
      busyUntil: null,
      pending: null,
    },
    useRules: input.useRules ?? [],
    events: [],
    counters: { evt: 0, mem: 0, fact: 0, conv: 0, rumor: 0 },
    refereeCalls: {},
    memories: {},
    observedUpTo: 0,
    reflections: {},
    relationships: createRelationships(input.npcs),
    facts: {},
    knowledge: {},
    secrets: {},
    rumors: [],
    lies: [],
    claimCounts: emptyClaimCounts(),
    claimsCheckedUpTo: 0,
    conversations: {},
    conversationCooldowns: {},
    journal: emptyJournal(playerLocation),
    mystery: null,
    outcome: null,
    rngState: createRng(input.seed).state(),
  };
  return structuredClone(world);
}
