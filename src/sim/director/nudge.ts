import type { FactId } from "@shared/ids";
import { restoreRng, type Rng } from "@shared/rng";
import { PLAYER } from "../actors";
import { pinGoals } from "../goals";
import { knows } from "../knowledge/knowledge";
import { GOALS_MAX } from "../npc-profile";
import { playScene } from "../mystery/scene";
import type { Nudge, NudgeRecord } from "../mystery/types";
import type { WorldState } from "../world";
import { DIRECTOR_CONFIG } from "./config";
import { isStalled } from "./stall";

// When the player is stuck, the director exposes one clue through the world (spec 180), never through a villager's
// words: a hidden thing comes to light, a villager who knows something is given a reason to go where the player is,
// or something witnessable happens. The ways are data in the seed (`nudges`). At most one a day, each one logged.

/** The goal an `approach` nudge pins for today. Code-written, about where to go, never what to say. */
export function approachGoal(placeName: string): string {
  return `Go and find the newcomer at ${placeName} today`;
}

/** True if the nudge can be done in this world now. O(G). */
function canDo(world: WorldState, nudge: Nudge): boolean {
  switch (nudge.kind) {
    case "reveal":
      return (
        world.objects[nudge.change.objectId]?.properties[nudge.change.property] !==
        nudge.change.value
      );
    case "approach": {
      const npc = world.npcs[nudge.npc];
      return (
        npc !== undefined &&
        knows(world, nudge.npc, nudge.factId) &&
        npc.pinnedGoals.length < GOALS_MAX
      );
    }
    case "scene":
      return true;
  }
}

/**
 * The nudges that could help now: for required facts the player doesn't hold, the ones that can be done, in seed order.
 * O(N + R) for N nudges and R required facts.
 */
export function possibleNudges(world: WorldState): Nudge[] {
  const mystery = world.mystery;
  if (mystery === null) return [];
  const missing = new Set<FactId>(
    mystery.solution.requiredFactIds.filter((id) => !knows(world, PLAYER, id)),
  );
  return mystery.nudges.filter((nudge) => missing.has(nudge.factId) && canDo(world, nudge));
}

/** True if the director already nudged today. O(1). */
export function nudgedToday(world: WorldState): boolean {
  return world.mystery?.nudgeLog.at(-1)?.day === world.time.day;
}

/** Does one nudge now (no checks). O(cost of a scene or a pin). */
function apply(world: WorldState, nudge: Nudge): WorldState {
  const day = world.time.day;
  switch (nudge.kind) {
    case "reveal":
      return playScene(world, {
        locationId: nudge.locationId,
        kind: "reveal",
        text: nudge.text,
        change: nudge.change,
        teaches: [nudge.factId],
        source: "director",
      });
    case "approach": {
      const npc = world.npcs[nudge.npc];
      const place = world.graph.locations[world.player.location]?.name ?? "the square";
      const goal = approachGoal(place);
      // First, so it is the first goal they read today.
      const pinned = pinGoals(world, nudge.npc, [goal, ...(npc?.pinnedGoals ?? [])]);
      const mystery = pinned.mystery;
      return mystery
        ? {
            ...pinned,
            mystery: {
              ...mystery,
              directorPins: [...mystery.directorPins, { npc: nudge.npc, goal, day }],
            },
          }
        : pinned;
    }
    case "scene": {
      const minute = world.time.minute;
      const scene = {
        locationId: nudge.locationId,
        kind: "reveal" as const,
        text: nudge.text,
        teaches: [nudge.factId],
      };
      if (nudge.minute <= minute) return playScene(world, { ...scene, source: "director" });
      const mystery = world.mystery;
      if (!mystery) return world;
      // Later today: it joins the timeline, which plays it when its time comes.
      return {
        ...world,
        mystery: {
          ...mystery,
          timeline: [
            ...mystery.timeline,
            { ...scene, id: `director-day-${day}`, at: { day, minute: nudge.minute } },
          ],
        },
      };
    }
  }
}

/**
 * Exposes one clue: picks, with `rng`, one of the required facts the player doesn't hold that has a nudge that can be
 * done, does its first such nudge, and logs it. Returns the world unchanged if the director already nudged today or
 * nothing can be done. Pure apart from drawing from `rng`. O(N + R + cost of the nudge).
 */
export function nudge(world: WorldState, rng: Rng): WorldState {
  if (world.mystery === null || nudgedToday(world)) return world;
  const options = possibleNudges(world);
  if (options.length === 0) return world;
  const facts = [...new Set(options.map((option) => option.factId))];
  const fact = rng.pick(facts);
  const chosen = options.find((option) => option.factId === fact);
  if (!chosen) return world;
  const done = apply(world, chosen);
  const mystery = done.mystery;
  if (!mystery) return done;
  const record: NudgeRecord = { day: world.time.day, time: world.time, nudge: chosen };
  return { ...done, mystery: { ...mystery, nudgeLog: [...mystery.nudgeLog, record] } };
}

/**
 * Takes back the director's `approach` goals from earlier days: each was for one day only. O(P + G) for P pins.
 */
export function expireDirectorPins(world: WorldState): WorldState {
  const mystery = world.mystery;
  if (mystery === null) return world;
  const old = mystery.directorPins.filter((pin) => pin.day < world.time.day);
  if (old.length === 0) return world;
  let next: WorldState = {
    ...world,
    mystery: {
      ...mystery,
      directorPins: mystery.directorPins.filter((pin) => pin.day >= world.time.day),
    },
  };
  for (const pin of old) {
    const npc = next.npcs[pin.npc];
    if (!npc) continue;
    const npcs = {
      ...next.npcs,
      [pin.npc]: {
        ...npc,
        pinnedGoals: npc.pinnedGoals.filter((g) => g !== pin.goal),
        goals: npc.goals.filter((g) => g !== pin.goal),
      },
    };
    next = { ...next, npcs: npcs };
  }
  return next;
}

/**
 * The director's turn, run by the tick: yesterday's goals are taken back, and if the player is stuck, it is late enough
 * in the day, and there was no nudge today, one nudge is made with the world's own random generator (its state saved
 * back, so runs repeat exactly). O(cost of `nudge`).
 */
export function runDirector(world: WorldState, config = DIRECTOR_CONFIG): WorldState {
  const next = expireDirectorPins(world);
  if (next.time.minute < config.nudgeFromMinute || !isStalled(next, config) || nudgedToday(next))
    return next;
  const rng = restoreRng(next.rngState);
  const nudged = nudge(next, rng);
  return nudged === next ? next : { ...nudged, rngState: rng.state() };
}
