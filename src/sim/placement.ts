import { z } from "zod";
import type { LocationId, NpcId, ObjectId } from "@shared/ids";
import { err, ok, type Result } from "@shared/result";
import { compareStrings, entriesOf, sortedKeys } from "@shared/records";
import { ActorIdSchema, PLAYER } from "./actors";
import { LocationIdSchema } from "./locations";
import { isContainer, ObjectIdSchema, type WorldObject } from "./objects";

// Where each object is. Placements live in world state keyed by object id, never on the object, so there is
// exactly one answer to "where is it?". Containers are objects with the `container` tag (objects.ts).

export const PlacementSchema = z.union([
  z.strictObject({ at: LocationIdSchema }),
  z.strictObject({ heldBy: ActorIdSchema }),
  z.strictObject({ inside: ObjectIdSchema }),
  /** Used up (eaten, burned): still a known object, but no longer anywhere in the world. */
  z.strictObject({ gone: z.literal(true) }),
]);

export type Placement = z.infer<typeof PlacementSchema>;

export type Placements = Readonly<Record<ObjectId, Placement>>;

/** The parts of world state (spec 042) that placement lookups read. */
export interface PlacementWorld {
  readonly placements: Placements;
  readonly npcs: Readonly<Record<NpcId, { readonly location: LocationId }>>;
  readonly player: { readonly location: LocationId };
}

/**
 * Resolves an object to the location it is in, following containers and whoever holds it.
 * Time and space O(D) for a nesting depth of D.
 */
export function locationOf(world: PlacementWorld, objectId: ObjectId): Result<LocationId, string> {
  const visited = new Set<ObjectId>();
  let current = objectId;
  for (;;) {
    const placement = world.placements[current];
    if (!placement) return err(`${current} has no placement`);
    if ("at" in placement) return ok(placement.at);
    if ("gone" in placement) return err(`${current} is gone`);
    if ("heldBy" in placement) {
      const holder = placement.heldBy === PLAYER ? world.player : world.npcs[placement.heldBy];
      return holder
        ? ok(holder.location)
        : err(`${current} is held by unknown ${placement.heldBy}`);
    }
    visited.add(current);
    if (visited.has(placement.inside)) return err(`placement cycle at ${placement.inside}`);
    current = placement.inside;
  }
}

/**
 * Objects directly inside a container (not the contents of containers within it), sorted by id.
 * Time O(P + K log K) for P placements and K results, space O(K).
 */
export function contentsOf(
  world: Pick<PlacementWorld, "placements">,
  containerId: ObjectId,
): ObjectId[] {
  const contents: ObjectId[] = [];
  for (const [id, placement] of entriesOf(world.placements)) {
    if ("inside" in placement && placement.inside === containerId) contents.push(id);
  }
  return contents.sort(compareStrings);
}

/** What placements may point at, for checking that every `at` and `heldBy` refers to something real. */
export interface PlacementTargets {
  readonly locations: Readonly<Record<LocationId, unknown>>;
  readonly npcs: Readonly<Record<NpcId, unknown>>;
}

/**
 * Checks that placements are consistent with the objects: every placed object exists, anything placed inside
 * something is inside an existing container that has room, and no object is inside itself or its own contents.
 * When `targets` is given, every `at` location and `heldBy` villager must also exist (the player always does).
 * Returns every problem found. Time O(N + P log P) for N objects and P placements, space O(N + P).
 */
export function validatePlacements(
  objects: Readonly<Record<ObjectId, WorldObject>>,
  placements: Placements,
  targets?: PlacementTargets,
): Result<undefined, string[]> {
  const problems: string[] = [];
  const entries = entriesOf(placements).sort(([a], [b]) => compareStrings(a, b));
  const inside = new Map<ObjectId, ObjectId>();
  const filled = new Map<ObjectId, number>();

  for (const [id, placement] of entries) {
    if (!objects[id]) problems.push(`${id} is placed but is not a known object`);
    if ("at" in placement) {
      if (targets && !targets.locations[placement.at]) {
        problems.push(`${id} is at unknown location ${placement.at}`);
      }
      continue;
    }
    if ("heldBy" in placement) {
      if (targets && placement.heldBy !== PLAYER && !targets.npcs[placement.heldBy]) {
        problems.push(`${id} is held by unknown ${placement.heldBy}`);
      }
      continue;
    }
    if ("gone" in placement) continue;
    const container = objects[placement.inside];
    if (!container) {
      problems.push(`${id} is inside unknown object ${placement.inside}`);
      continue;
    }
    if (!isContainer(container)) {
      problems.push(`${id} is inside ${placement.inside}, which is not a container`);
      continue;
    }
    inside.set(id, placement.inside);
    filled.set(placement.inside, (filled.get(placement.inside) ?? 0) + 1);
  }

  for (const [containerId, count] of [...filled].sort(([a], [b]) => compareStrings(a, b))) {
    const capacity = objects[containerId]?.capacity;
    if (capacity !== undefined && count > capacity) {
      problems.push(`${containerId} holds ${count} objects but its capacity is ${capacity}`);
    }
  }

  problems.push(
    ...findCycles(
      entries.map(([id]) => id),
      inside,
    ),
  );
  return problems.length > 0 ? err(problems) : ok(undefined);
}

/**
 * Objects that have no placement, as one problem each, sorted by id. Together with `validatePlacements`
 * this gives "every object has exactly one placement": a record holds at most one per object.
 * Time O(N log N), space O(N).
 */
export function missingPlacements(
  objects: Readonly<Record<ObjectId, WorldObject>>,
  placements: Placements,
): string[] {
  return sortedKeys(objects)
    .filter((id) => !placements[id])
    .map((id) => `${id} has no placement`);
}

/**
 * Follows each `inside` chain once, reporting each cycle a single time.
 * Time O(N), space O(N): every object is walked at most once across all chains.
 */
function findCycles(ids: readonly ObjectId[], inside: ReadonlyMap<ObjectId, ObjectId>): string[] {
  const cycles: string[] = [];
  const finished = new Set<ObjectId>();
  for (const start of ids) {
    const path: ObjectId[] = [];
    const onPath = new Map<ObjectId, number>();
    let current: ObjectId | undefined = start;
    while (current !== undefined && !finished.has(current)) {
      const seenAt = onPath.get(current);
      if (seenAt !== undefined) {
        const loop = [...path.slice(seenAt), current];
        cycles.push(`placement cycle: ${loop.join(" is inside ")}`);
        break;
      }
      onPath.set(current, path.length);
      path.push(current);
      current = inside.get(current);
    }
    for (const id of path) finished.add(id);
  }
  return cycles;
}
