import type { FactId, NpcId } from "@shared/ids";
import { entriesOf, compareStrings, sortedKeys } from "@shared/records";
import { PLAYER, type ActorId, type ActorState } from "./actors";
import { compareTime, formatTime, type GameTime } from "./clock";
import { IMPORTANCE_MAX, IMPORTANCE_MIN } from "./memory/types";
import { RELATIONSHIP_MAX, RELATIONSHIP_MIN } from "./relationships";
import { MAX_PLAN_STEPS } from "./actions/plan-state";
import { GOALS_MAX } from "./npc-profile";
import { RECENT_INTENTS_MAX } from "./npc-state";
import { CARRY_LIMIT } from "./inventory";
import { missingPlacements, validatePlacements } from "./placement";
import type { WorldState } from "./world";

// Catches impossible states early. The checker only reports; it never repairs anything. Tests run it, and
// the tick scheduler runs it after every tick in dev builds (scheduler.ts).

/**
 * Every rule the world must always satisfy, as one message per violation (empty means the world is sound):
 * - every object has exactly one placement, and every placement belongs to an object
 * - containers hold only containable things within capacity, and nothing is inside itself
 * - every placement points at a real location, villager, or container
 * - every actor is at a known location, and carries no more than the carry limit
 * - an actor mid-walk is busy, is still where the walk began, and is heading somewhere real
 * - every villager's energy and hunger are within 0–100, and no plan, goal list, or intent history is longer than its limit
 * - a villager is `thinking` exactly when `thinkingSince` is set
 * - referee call counts are whole numbers >= 1, for real villagers, on days that have started
 * - memories belong to the villager whose stream they are in, have unique ids and importance 1–10, are in time order,
 *   and none is later than now; the observation cursor is not past the last event handed out
 * - reflection jobs belong to real villagers and are for days that have started
 * - relationships are from real villagers to other real villagers or the player, with whole scores within -10–10
 * - every pinned goal is one of the villager's goals
 * - facts are stored under their own id, and every fact a fact contradicts exists
 * - knowledge is held by real actors about real facts, learned no later than now; secrets are real villagers' real
 *   facts; rumors and lies name real actors and facts; claim counts are whole numbers; the claim cursor is not past the
 *   last event handed out; the journal's clues are clue facts the player holds, and its rumors exist
 * - conversations have two or more different, real people; an active one has its lines and nothing ended about it, an
 *   ended one has no lines left and says why; nobody is in two active conversations; a villager's `inConversation` is
 *   exactly the active conversation they are in
 * - the mystery's culprit is a real villager and its required facts, timeline lessons and nudges name real facts; the
 *   timeline events marked done exist; director pins are pinned goals of real villagers; a run with an outcome has a
 *   mystery
 * - event times never go backwards
 * Time O(N + P log P + A + M + R + K) for N objects, P placements, A actors, M events, R memories and relationships,
 * and K facts, knowledge entries, secrets, rumors, and lies. Space O(N + P + A + R).
 */
export function checkInvariants(world: WorldState): string[] {
  const violations: string[] = [];

  const placed = validatePlacements(world.objects, world.placements, {
    locations: world.graph.locations,
    npcs: world.npcs,
  });
  if (!placed.ok) violations.push(...placed.error);
  violations.push(...missingPlacements(world.objects, world.placements));

  for (const id of sortedKeys(world.npcs)) {
    const npc = world.npcs[id];
    if (!npc) continue;
    if (
      npc.offMap &&
      (npc.pending !== null ||
        npc.busyUntil !== null ||
        npc.thinking ||
        npc.inConversation !== null ||
        npc.plan.length > 0)
    )
      violations.push(`${id} is off-map but has active work or conversation`);
    if (npc.presentSince && compareTime(npc.presentSince, world.time) > 0)
      violations.push(`${id} presence starts in the future`);
    if (npc.id !== id) violations.push(`villager ${id} has a state with id ${npc.id}`);
    if (!world.graph.locations[npc.location]) {
      violations.push(`${id} is at unknown location ${npc.location}`);
    }
  }
  if (world.player.offMap) violations.push("the player cannot be off-map");
  if (world.player.id !== PLAYER) violations.push(`the player's state has id ${world.player.id}`);
  if (!world.graph.locations[world.player.location]) {
    violations.push(`${PLAYER} is at unknown location ${world.player.location}`);
  }

  for (const actor of [...Object.values(world.npcs), world.player]) {
    violations.push(...pendingViolations(world, actor));
  }
  for (const id of sortedKeys(world.npcs)) {
    const npc = world.npcs[id];
    if (!npc) continue;
    for (const [name, value] of [
      ["energy", npc.energy],
      ["hunger", npc.hunger],
    ] as const) {
      if (!Number.isFinite(value) || value < 0 || value > 100) {
        violations.push(`${id} has ${name} ${value}, outside 0–100`);
      }
    }
    if (npc.plan.length > MAX_PLAN_STEPS) {
      violations.push(
        `${id} has a plan of ${npc.plan.length} steps; the most is ${MAX_PLAN_STEPS}`,
      );
    }
    if (npc.goals.length > GOALS_MAX) {
      violations.push(`${id} has ${npc.goals.length} goals; the most is ${GOALS_MAX}`);
    }
    if (npc.recentIntents.length > RECENT_INTENTS_MAX) {
      violations.push(
        `${id} remembers ${npc.recentIntents.length} recent intents; the most is ${RECENT_INTENTS_MAX}`,
      );
    }
    if (npc.thinking !== (npc.thinkingSince !== null)) {
      violations.push(`${id} is ${npc.thinking ? "" : "not "}thinking but thinkingSince disagrees`);
    }
    if (!Number.isInteger(npc.fallbacks) || npc.fallbacks < 0) {
      violations.push(`${id} has fallbacks ${npc.fallbacks}; expected a whole number >= 0`);
    }
    const goals = new Set(npc.goals);
    for (const goal of npc.pinnedGoals) {
      if (!goals.has(goal))
        violations.push(`${id} has pinned goal "${goal}" missing from their goals`);
    }
  }

  violations.push(...carryLimitViolations(world));
  violations.push(...refereeCallViolations(world));
  violations.push(...memoryViolations(world));
  violations.push(...relationshipViolations(world));
  violations.push(...knowledgeViolations(world));
  violations.push(...conversationViolations(world));

  for (let i = 1; i < world.events.length; i++) {
    const before = world.events[i - 1];
    const after = world.events[i];
    if (before && after && compareTime(before.time, after.time) > 0) {
      violations.push(
        `event times go backwards: ${before.id} at ${formatTime(before.time)} comes before ${after.id} at ${formatTime(after.time)}`,
      );
    }
  }
  return violations;
}

/** Problems with an action in progress. O(1). */
function pendingViolations(world: WorldState, actor: ActorState): string[] {
  const { pending } = actor;
  if (pending === null) return [];
  const problems: string[] = [];
  if (actor.busyUntil === null) problems.push(`${actor.id} has a pending move but is not busy`);
  if (pending.from !== actor.location) {
    problems.push(`${actor.id} is mid-move from ${pending.from} but is at ${actor.location}`);
  }
  if (!world.graph.locations[pending.to]) {
    problems.push(`${actor.id} is moving to unknown location ${pending.to}`);
  }
  return problems;
}

/** Problems with the referee call counts. Time O(D * N) for D days with calls and N villagers. */
function refereeCallViolations(world: WorldState): string[] {
  const problems: string[] = [];
  for (const key of sortedKeys(world.refereeCalls)) {
    const day = Number(key);
    if (!Number.isInteger(day) || day < 1 || day > world.time.day) {
      problems.push(
        `referee calls are counted for day "${key}", which is not a day that has started`,
      );
    }
    const byNpc = world.refereeCalls[key] ?? {};
    for (const id of sortedKeys(byNpc)) {
      const count = byNpc[id];
      if (!world.npcs[id]) problems.push(`referee calls are counted for unknown villager ${id}`);
      if (count === undefined || !Number.isInteger(count) || count < 1) {
        problems.push(
          `${id} has ${count} referee calls on day ${key}; expected a whole number >= 1`,
        );
      }
    }
  }
  return problems;
}

/** Problems with memories, the observation cursor, and reflection jobs. Time O(R + N log N) for R memories. */
function memoryViolations(world: WorldState): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const id of sortedKeys(world.memories)) {
    if (!world.npcs[id]) problems.push(`memories are kept for unknown villager ${id}`);
    let previous: GameTime | null = null;
    for (const memory of world.memories[id] ?? []) {
      if (memory.npcId !== id)
        problems.push(`${memory.id} belongs to ${memory.npcId} but is in ${id}'s memories`);
      if (seen.has(memory.id)) problems.push(`memory id ${memory.id} is used twice`);
      seen.add(memory.id);
      if (
        !Number.isInteger(memory.importance) ||
        memory.importance < IMPORTANCE_MIN ||
        memory.importance > IMPORTANCE_MAX
      ) {
        problems.push(
          `${memory.id} has importance ${memory.importance}, outside ${IMPORTANCE_MIN}–${IMPORTANCE_MAX}`,
        );
      }
      if (compareTime(memory.time, world.time) > 0)
        problems.push(`${memory.id} is from the future`);
      if (previous && compareTime(previous, memory.time) > 0)
        problems.push(`${id}'s memories are out of time order at ${memory.id}`);
      previous = memory.time;
    }
  }
  const handedOut = world.counters.evt ?? 0;
  if (
    !Number.isInteger(world.observedUpTo) ||
    world.observedUpTo < 0 ||
    world.observedUpTo > handedOut
  ) {
    problems.push(
      `observedUpTo is ${world.observedUpTo}, but the last event handed out is ${handedOut}`,
    );
  }
  for (const id of sortedKeys(world.reflections)) {
    const job = world.reflections[id];
    if (!world.npcs[id] || job?.npcId !== id)
      problems.push(`reflection job for ${id} does not belong to a villager in the world`);
    if (job && (!Number.isInteger(job.day) || job.day < 1 || job.day > world.time.day)) {
      problems.push(`${id}'s reflection job is for day ${job.day}, which has not started`);
    }
  }
  return problems;
}

/** Problems with relationships. Time O(N * T) for N villagers with T targets each. */
function relationshipViolations(world: WorldState): string[] {
  const problems: string[] = [];
  for (const id of sortedKeys(world.relationships)) {
    if (!world.npcs[id]) problems.push(`relationships are kept for unknown villager ${id}`);
    const targets = world.relationships[id] ?? {};
    for (const target of sortedKeys(targets)) {
      if (target === id) problems.push(`${id} has a relationship with themselves`);
      else if (target !== PLAYER && !world.npcs[target])
        problems.push(`${id} has a relationship with unknown ${target}`);
      const relation = targets[target];
      for (const [name, value] of [
        ["trust", relation?.trust],
        ["affection", relation?.affection],
      ] as const) {
        if (
          value === undefined ||
          !Number.isInteger(value) ||
          value < RELATIONSHIP_MIN ||
          value > RELATIONSHIP_MAX
        ) {
          problems.push(
            `${id}'s ${name} for ${target} is ${value}, outside ${RELATIONSHIP_MIN}–${RELATIONSHIP_MAX}`,
          );
        }
      }
    }
  }
  return problems;
}

/** Problems with facts, knowledge, secrets, rumors, lies, and claim counting. Time O(K log K) for K entries. */
function knowledgeViolations(world: WorldState): string[] {
  const problems: string[] = [];
  const isActor = (id: string) => id === PLAYER || world.npcs[id as NpcId] !== undefined;
  const isFact = (id: string) => world.facts[id as FactId] !== undefined;
  for (const id of sortedKeys(world.facts)) {
    const fact = world.facts[id];
    if (fact?.id !== id) problems.push(`fact ${id} is stored with id ${fact?.id}`);
    for (const other of fact?.contradicts ?? []) {
      if (!isFact(other)) problems.push(`${id} contradicts unknown fact ${other}`);
    }
  }
  for (const actor of sortedKeys(world.knowledge)) {
    if (!isActor(actor)) problems.push(`knowledge is kept for unknown actor ${actor}`);
    const own = world.knowledge[actor] ?? {};
    for (const fact of sortedKeys(own)) {
      if (!isFact(fact)) problems.push(`${actor} knows unknown fact ${fact}`);
      const known = own[fact];
      if (known && compareTime(known.learnedAt, world.time) > 0)
        problems.push(`${actor} learned ${fact} in the future`);
    }
  }
  for (const npc of sortedKeys(world.secrets)) {
    if (!world.npcs[npc]) problems.push(`secrets are kept for unknown villager ${npc}`);
    for (const fact of sortedKeys(world.secrets[npc] ?? {})) {
      if (!isFact(fact)) problems.push(`${npc} keeps unknown fact ${fact} secret`);
    }
  }
  for (const rumor of world.rumors) {
    if (!isActor(rumor.origin))
      problems.push(`${rumor.id} started with unknown actor ${rumor.origin}`);
    if (rumor.factId !== null && !isFact(rumor.factId))
      problems.push(`${rumor.id} is about unknown fact ${rumor.factId}`);
    for (const listener of rumor.heardBy) {
      if (!isActor(listener)) problems.push(`${rumor.id} was heard by unknown actor ${listener}`);
    }
  }
  for (const lie of world.lies) {
    if (!isActor(lie.speaker) || !isActor(lie.listener) || lie.speaker === lie.listener)
      problems.push(
        `a lie from ${lie.speaker} to ${lie.listener} names unknown or the same actors`,
      );
    if (!world.facts[lie.factId] || world.facts[lie.factId]?.truth !== false)
      problems.push(`a lie from ${lie.speaker} is about ${lie.factId}, which is not a false fact`);
  }
  for (const [category, count] of Object.entries(world.claimCounts)) {
    if (!Number.isInteger(count) || count < 0)
      problems.push(`claim count for ${category} is ${count}; expected a whole number >= 0`);
  }
  for (const clue of world.journal.clues) {
    if (!world.facts[clue.factId]?.clue)
      problems.push(`the journal lists ${clue.factId}, which is not a clue`);
    if (!world.knowledge[PLAYER]?.[clue.factId])
      problems.push(`the journal lists ${clue.factId}, which the player does not hold`);
  }
  for (const id of world.journal.metPeople)
    if (!world.npcs[id]) problems.push(`journal lists unknown met villager ${id}`);
  for (const id of world.journal.visitedPlaces)
    if (!world.graph.locations[id]) problems.push(`journal lists unknown visited place ${id}`);
  if (new Set(world.journal.metPeople).size !== world.journal.metPeople.length)
    problems.push("journal repeats a met villager");
  if (new Set(world.journal.visitedPlaces).size !== world.journal.visitedPlaces.length)
    problems.push("journal repeats a visited place");
  problems.push(...mysteryProblems(world));
  const rumorIds = new Set<string>(world.rumors.map((rumor) => rumor.id));
  for (const heard of world.journal.rumors) {
    if (!rumorIds.has(heard.rumorId))
      problems.push(`the journal lists unknown rumor ${heard.rumorId}`);
  }
  const handedOut = world.counters.evt ?? 0;
  if (
    !Number.isInteger(world.claimsCheckedUpTo) ||
    world.claimsCheckedUpTo < 0 ||
    world.claimsCheckedUpTo > handedOut
  ) {
    problems.push(
      `claimsCheckedUpTo is ${world.claimsCheckedUpTo}, but the last event handed out is ${handedOut}`,
    );
  }
  return problems;
}

/** Problems with conversations and who is in them. Time O(C * P + N) for C conversations of P people. */
function conversationViolations(world: WorldState): string[] {
  const problems: string[] = [];
  const activeOf = new Map<string, string>();
  for (const id of sortedKeys(world.conversations)) {
    const conversation = world.conversations[id];
    if (!conversation) continue;
    if (conversation.id !== id)
      problems.push(`conversation ${id} is stored with id ${conversation.id}`);
    const people = new Set(conversation.participants);
    if (people.size < 2 || people.size !== conversation.participants.length)
      problems.push(`${id} needs two or more different people`);
    for (const actor of conversation.participants) {
      if (actor !== PLAYER && !world.npcs[actor])
        problems.push(`${id} has unknown participant ${actor}`);
      if (conversation.status !== "active") continue;
      const other = activeOf.get(actor);
      if (other !== undefined)
        problems.push(`${actor} is in two active conversations: ${other} and ${id}`);
      activeOf.set(actor, id);
    }
    if (!world.graph.locations[conversation.locationId])
      problems.push(`${id} is at unknown location ${conversation.locationId}`);
    if (conversation.status === "active") {
      if (conversation.endReason !== undefined || conversation.endedAt !== undefined)
        problems.push(`${id} is active but has an end`);
      if (conversation.turns.length > conversation.lineCount)
        problems.push(`${id} has more lines than its line count`);
    } else if (conversation.turns.length > 0 || conversation.endReason === undefined) {
      problems.push(`${id} has ended but still holds lines or has no reason`);
    }
  }
  for (const id of sortedKeys(world.npcs)) {
    const marked = world.npcs[id]?.inConversation ?? null;
    const actual = activeOf.get(id) ?? null;
    if (marked !== actual)
      problems.push(`${id} is marked in conversation ${marked} but is in ${actual}`);
  }
  return problems;
}

/** Counts held objects per actor in one pass over placements. Time O(P + A log A), space O(A). */
function carryLimitViolations(world: WorldState): string[] {
  const counts = new Map<ActorId, number>();
  for (const [, placement] of entriesOf(world.placements)) {
    if ("heldBy" in placement) {
      counts.set(placement.heldBy, (counts.get(placement.heldBy) ?? 0) + 1);
    }
  }
  return [...counts]
    .filter(([, count]) => count > CARRY_LIMIT)
    .sort(([a], [b]) => compareStrings(a, b))
    .map(([actor, count]) => `${actor} carries ${count} items but the limit is ${CARRY_LIMIT}`);
}

/** Throws one error listing every violation. Meant for tests and dev builds, not for production. */
export function assertInvariants(world: WorldState): void {
  const violations = checkInvariants(world);
  if (violations.length > 0) {
    throw new Error(
      `World invariants violated:\n${violations.map((violation) => `  - ${violation}`).join("\n")}`,
    );
  }
}

/** The mystery's part of the checks (spec 173). O(F + T + N + P) for its facts, timeline, nudges and pins. */
function mysteryProblems(world: WorldState): string[] {
  const mystery = world.mystery;
  if (mystery === null) {
    return world.outcome === null ? [] : [`the run has outcome ${world.outcome} but no mystery`];
  }
  const problems: string[] = [];
  const fact = (id: string, where: string) => {
    if (!world.facts[id as FactId])
      problems.push(`the mystery's ${where} names unknown fact ${id}`);
  };
  if (!world.npcs[mystery.solution.culprit]) {
    problems.push(`the mystery's culprit ${mystery.solution.culprit} is not a villager`);
  }
  mystery.solution.requiredFactIds.forEach((id) => fact(id, "solution"));
  mystery.timeline.forEach((event) => {
    (event.teaches ?? []).forEach((id) => fact(id, `timeline ${event.id}`));
    if (event.npcId && !world.npcs[event.npcId])
      problems.push(`timeline ${event.id} names unknown villager ${event.npcId}`);
  });
  mystery.nudges.forEach((nudge) => fact(nudge.factId, "nudges"));
  const timelineIds = new Set(mystery.timeline.map((event) => event.id));
  for (const done of mystery.timelineDone) {
    if (!timelineIds.has(done))
      problems.push(`timeline event ${done} is marked done but isn't in the timeline`);
  }
  for (const pin of mystery.directorPins) {
    if (!world.npcs[pin.npc]?.pinnedGoals.includes(pin.goal)) {
      problems.push(`the director's goal for ${pin.npc} is not one of their pinned goals`);
    }
  }
  return problems;
}
