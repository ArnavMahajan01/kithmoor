import { assertNever } from "@shared/assert-never";
import type { LocationId, NpcId, ObjectId } from "@shared/ids";
import { entriesOf, sortedKeys } from "@shared/records";
import { err, ok, type Result } from "@shared/result";
import type { ActorId } from "@sim/actors";
import type { Action } from "@sim/actions/types";
import type { WorldState } from "@sim/world";
import { castList, profileOf, type Cast } from "../cast";
import {
  normalizeName,
  PLAYER_CANDIDATE,
  resolveActor,
  resolveLocation,
  resolveObject,
  type NameCandidate,
} from "../resolve-names";
import type { ProposedStep } from "./schema";

// Turning the words in a model's plan into actions the world understands. Order matters in a plan, so the first step
// that cannot be understood stops the mapping: everything after it is left unmapped.

/** Every name a plan might use, by kind. Built once per decision. */
export interface NameBook {
  readonly objects: readonly NameCandidate<ObjectId>[];
  readonly locations: readonly NameCandidate<LocationId>[];
  readonly actors: readonly NameCandidate<ActorId>[];
}

/**
 * The names in the world: every object that still exists (with its aliases), every place, and every villager (by
 * name, and by role such as "the fisherman") plus the player. Sorted by id so ties always break the same way.
 * Time O(O + L + N), space the same.
 */
export function buildNameBook(world: WorldState, cast: Cast): NameBook {
  const objects = sortedKeys(world.objects)
    .filter((id) => {
      const placement = world.placements[id];
      return placement !== undefined && !("gone" in placement);
    })
    .map((id) => {
      const object = world.objects[id];
      return { id, name: object?.name ?? "", aliases: object?.aliases };
    });
  const locations = entriesOf(world.graph.locations)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([id, location]) => ({ id, name: location.name, aliases: location.aliases }));
  const actors: NameCandidate<ActorId>[] = castList(cast).map((profile) => ({
    id: profile.id,
    name: profile.name,
    aliases: [profile.role],
  }));
  actors.push(PLAYER_CANDIDATE);
  return { objects, locations, actors };
}

/** Ways to say "my own home", which depend on who is speaking, so they cannot be a content alias. */
const HOME_PHRASES: ReadonlySet<string> = new Set([
  "home",
  "back home",
  "my home",
  "my house",
  "my cottage",
  "my place",
]);

/** Ways to say "myself" when using a thing on oneself. */
const SELF_PHRASES: ReadonlySet<string> = new Set(["myself", "me", "self", "yourself", "oneself"]);

const lowerTrimmed = (text: string): string => text.toLowerCase().replace(/\s+/g, " ").trim();

/** One planned step in plain words, using the model's own names, for the transcript. O(1). */
export function describeProposedStep(step: ProposedStep): string {
  switch (step.type) {
    case "move_to":
      return `walk to ${step.place}`;
    case "pick_up":
      return `pick up ${step.object}`;
    case "drop":
      return `put down ${step.object}${step.into === undefined ? "" : ` in ${step.into}`}`;
    case "give":
      return `give ${step.object} to ${step.to}`;
    case "say":
      return `say ${JSON.stringify(step.text)}${step.to === undefined ? "" : ` to ${step.to}`}`;
    case "use":
      return `use ${step.object}${step.on === undefined ? "" : ` on ${step.on}`}`;
    case "wait":
      return `wait ${step.minutes} minutes${step.activity === undefined ? "" : `, ${step.activity}`}`;
    default:
      return assertNever(step);
  }
}

function mapStep(
  step: ProposedStep,
  book: NameBook,
  npcId: NpcId,
  homeId: LocationId,
): Result<Action, string> {
  const object = (name: string): Result<ObjectId, string> => {
    const id = resolveObject(name, book.objects);
    return id === null ? err(`nothing called "${name}"`) : ok(id);
  };
  const person = (name: string): Result<ActorId, string> => {
    const id = resolveActor(name, book.actors);
    return id === null ? err(`nobody called "${name}"`) : ok(id);
  };

  switch (step.type) {
    case "move_to": {
      if (HOME_PHRASES.has(lowerTrimmed(step.place))) return ok({ type: "move_to", to: homeId });
      const id = resolveLocation(step.place, book.locations);
      return id === null ? err(`no place called "${step.place}"`) : ok({ type: "move_to", to: id });
    }
    case "pick_up": {
      const id = object(step.object);
      return id.ok ? ok({ type: "pick_up", objectId: id.value }) : id;
    }
    case "drop": {
      const id = object(step.object);
      if (!id.ok) return id;
      if (step.into === undefined) return ok({ type: "drop", objectId: id.value });
      const into = object(step.into);
      return into.ok ? ok({ type: "drop", objectId: id.value, into: into.value }) : into;
    }
    case "give": {
      const id = object(step.object);
      if (!id.ok) return id;
      const to = person(step.to);
      return to.ok ? ok({ type: "give", objectId: id.value, to: to.value }) : to;
    }
    case "say": {
      const text = step.text.trim();
      if (text === "") return err("nothing to say");
      if (step.to === undefined) return ok({ type: "say", text });
      const to = person(step.to);
      return to.ok ? ok({ type: "say", text, to: to.value }) : to;
    }
    case "use": {
      const id = object(step.object);
      if (!id.ok) return id;
      if (step.on === undefined) return ok({ type: "use", objectId: id.value });
      if (SELF_PHRASES.has(normalizeName(step.on))) {
        return ok({ type: "use", objectId: id.value, targetId: npcId });
      }
      const targetObject = resolveObject(step.on, book.objects);
      if (targetObject !== null)
        return ok({ type: "use", objectId: id.value, targetId: targetObject });
      const targetActor = resolveActor(step.on, book.actors);
      if (targetActor !== null)
        return ok({ type: "use", objectId: id.value, targetId: targetActor });
      // Using something "on the river" means using it where you are: a place is the default target.
      if (resolveLocation(step.on, book.locations) !== null)
        return ok({ type: "use", objectId: id.value });
      return err(`nothing called "${step.on}" to use it on`);
    }
    case "wait":
      return ok({
        type: "wait",
        minutes: step.minutes,
        ...(step.activity === undefined ? {} : { activity: step.activity }),
      });
    default:
      return assertNever(step);
  }
}

export interface MappedPlan {
  /** The steps that were understood, in order, up to the first that was not. */
  readonly actions: readonly Action[];
  /** The first step that could not be understood and every step after it. */
  readonly unmapped: readonly ProposedStep[];
  /** Why the first unmapped step could not be understood; null when everything mapped. */
  readonly problem: string | null;
}

/**
 * Maps a model's plan to actions. Names are resolved with `resolve-names`; a name that matches nothing, or matches more
 * than one thing equally well, leaves that step and everything after it unmapped. Pure: nothing about the world changes,
 * and nothing asks a model (the referee, a later phase, handles what is left). Time O(S * names) for S steps.
 */
export function mapPlan(
  proposed: readonly ProposedStep[],
  world: WorldState,
  npcId: NpcId,
  cast: Cast,
): MappedPlan {
  const book = buildNameBook(world, cast);
  const { homeId } = profileOf(cast, npcId);
  const actions: Action[] = [];
  for (const [index, step] of proposed.entries()) {
    const mapped = mapStep(step, book, npcId, homeId);
    if (!mapped.ok) {
      return { actions, unmapped: proposed.slice(index), problem: mapped.error };
    }
    actions.push(mapped.value);
  }
  return { actions, unmapped: [], problem: null };
}
