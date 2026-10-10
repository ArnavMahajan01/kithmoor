import type { LocationId, NpcId, ObjectId } from "@shared/ids";
import { assertNever } from "@shared/assert-never";
import { sortedKeys } from "@shared/records";
import type { Action } from "@sim/actions/types";
import { objectPhrase } from "@sim/actions/rejection";
import { actorsAt, PLAYER, type ActorId } from "@sim/actors";
import { formatTime } from "@sim/clock";
import { describeEvent } from "@sim/event-text";
import { checkInvariants } from "@sim/invariants";
import { inventoryOf } from "@sim/inventory";
import { isClosed, isContainer } from "@sim/objects";
import { perceive, visibleObjectsAt } from "@sim/perception";
import { renderPerception, type NameLookup } from "@sim/perception-text";
import { dueThinkers } from "@sim/scheduler";
import type { NpcProfile } from "@sim/npc-profile";
import type { WorldState } from "@sim/world";
import { layoutLocations, type Point } from "./layout";

// Turns a world into plain data for the page to draw. Pure, so it can be tested without a browser.

const RECENT_EVENTS = 20;

export interface ActorMarker {
  readonly id: ActorId;
  readonly label: string;
  /** Index into the villager colour palette; null for the player. */
  readonly color: number | null;
}

export interface MapNode extends Point {
  readonly id: LocationId;
  readonly name: string;
  readonly indoors: boolean;
  readonly actors: readonly ActorMarker[];
  readonly objects: readonly string[];
}

export interface MapEdge {
  readonly from: LocationId;
  readonly to: LocationId;
  readonly minutes: number;
  readonly a: Point;
  readonly b: Point;
}

export interface MapView {
  readonly nodes: readonly MapNode[];
  readonly edges: readonly MapEdge[];
}

/** Draws every place, who is there, what can be seen there, and each path once. */
export function buildMapView(world: WorldState, names: NameLookup): MapView {
  const ids = sortedKeys(world.graph.locations);
  const layout = layoutLocations(ids);
  const villagerIds = sortedKeys(world.npcs);
  const point = (id: LocationId): Point => layout.get(id) ?? { x: 0, y: 0 };

  const nodes = ids.map((id): MapNode => {
    const location = world.graph.locations[id];
    return {
      id,
      name: location?.name ?? id,
      indoors: location?.indoors ?? false,
      ...point(id),
      actors: actorsAt(world, id).map(({ id: actorId }) => ({
        id: actorId,
        label: (names.actors[actorId] ?? "?").charAt(0).toUpperCase(),
        color: actorId === PLAYER ? null : villagerIds.indexOf(actorId),
      })),
      objects: visibleObjectsAt(world, id).map((objectId) => names.objects[objectId] ?? objectId),
    };
  });

  const edges: MapEdge[] = [];
  for (const from of ids) {
    for (const { to, minutes } of world.graph.neighbors[from] ?? []) {
      if (from < to) edges.push({ from, to, minutes, a: point(from), b: point(to) });
    }
  }
  return { nodes, edges };
}

/** One entry in a picker: what is sent when chosen, and what the person sees. */
export interface Choice<Id extends string = string> {
  readonly id: Id;
  readonly label: string;
}

export interface InspectorView {
  readonly id: NpcId;
  readonly name: string;
  readonly role: string;
  readonly place: string;
  readonly activity: string;
  readonly busy: string | null;
  readonly energy: number;
  readonly hunger: number;
  readonly mood: string;
  readonly nextThink: string;
  readonly due: boolean;
  readonly carrying: readonly string[];
  /** What this villager would see and hear if they looked right now (does not mark anything as heard). */
  readonly perception: string;
  /** Objects they could pick up: visible where they are. */
  readonly visibleObjects: readonly Choice<ObjectId>[];
  /** Objects they are holding. */
  readonly carried: readonly Choice<ObjectId>[];
  /** Containers they could drop something into: visible here or held, with "(closed)" where it applies. */
  readonly containers: readonly Choice<ObjectId>[];
  /** Everyone else at their place. */
  readonly peopleHere: readonly Choice<ActorId>[];
  /** Objects they could use: visible here or carried, sorted by id. */
  readonly usable: readonly Choice<ObjectId>[];
  /** What something could be used on: any usable object, anyone else here, or themselves. */
  readonly useTargets: readonly Choice<string>[];
  /** Their plan, one readable line per step. */
  readonly plan: readonly string[];
}

/** Everything about one villager, or null if there is no such villager. */
export function buildInspectorView(
  world: WorldState,
  id: NpcId,
  names: NameLookup,
  villagers: readonly Pick<NpcProfile, "id" | "role">[],
): InspectorView | null {
  const npc = world.npcs[id];
  if (!npc) return null;
  const objectChoice = (objectId: ObjectId): Choice<ObjectId> => ({
    id: objectId,
    label: names.objects[objectId] ?? objectId,
  });
  const visible = visibleObjectsAt(world, npc.location);
  const carried = inventoryOf(world, id);
  const peopleHere: Choice<ActorId>[] = actorsAt(world, npc.location)
    .filter((actor) => actor.id !== id)
    .map((actor) => ({ id: actor.id, label: names.actors[actor.id] ?? actor.id }));
  const usable = [...new Set([...visible, ...carried])].sort().map(objectChoice);
  const containers = [...visible, ...carried].filter((objectId) => {
    const object = world.objects[objectId];
    return object !== undefined && isContainer(object);
  });
  return {
    id,
    name: names.actors[id] ?? id,
    role: villagers.find((villager) => villager.id === id)?.role ?? "villager",
    place: names.locations[npc.location] ?? npc.location,
    activity: npc.activity,
    busy: npc.busyUntil ? formatTime(npc.busyUntil) : null,
    energy: npc.energy,
    hunger: npc.hunger,
    mood: npc.mood,
    nextThink: formatTime(npc.nextThinkAt),
    due: dueThinkers(world).includes(id),
    carrying: carried.map((objectId) => names.objects[objectId] ?? objectId),
    perception: renderPerception(perceive(world, id), names),
    visibleObjects: visible.map(objectChoice),
    carried: carried.map(objectChoice),
    containers: containers.map((objectId) => {
      const object = world.objects[objectId];
      const closed = object !== undefined && isClosed(object);
      return {
        id: objectId,
        label: `${names.objects[objectId] ?? objectId}${closed ? " (closed)" : ""}`,
      };
    }),
    peopleHere,
    usable,
    useTargets: [...usable, ...peopleHere, { id, label: "yourself" }],
    plan: npc.plan.map((step) => describeAction(step, names)),
  };
}

export interface SummaryView {
  readonly time: string;
  readonly timeOfDay: string;
  readonly due: readonly { readonly id: NpcId; readonly name: string }[];
  /** Newest first. */
  readonly events: readonly string[];
  readonly violations: readonly string[];
}

/** The clock, who is due to think, recent events, and the invariant check. */
export function buildSummaryView(world: WorldState, names: NameLookup): SummaryView {
  return {
    time: formatTime(world.time),
    timeOfDay: perceiveTimeOfDay(world),
    due: dueThinkers(world).map((id) => ({ id, name: names.actors[id] ?? id })),
    events: world.events
      .slice(-RECENT_EVENTS)
      .reverse()
      .map((event) => `${formatTime(event.time)} · ${describeEvent(event, names, null)}`),
    violations: checkInvariants(world),
  };
}

function perceiveTimeOfDay(world: WorldState): string {
  const first = sortedKeys(world.npcs)[0];
  return first ? perceive(world, first).timeOfDay : "";
}

/** One planned action as a short phrase, e.g. "pick up the candle". Ids become display names. */
export function describeAction(action: Action, names: NameLookup): string {
  const thing = (id: string) => {
    const name = names.objects[id as ObjectId];
    return name ? objectPhrase(name) : "something";
  };
  const person = (id: ActorId) => names.actors[id] ?? "someone";
  switch (action.type) {
    case "move_to":
      return `walk to ${names.locations[action.to] ?? "somewhere"}`;
    case "pick_up":
      return `pick up ${thing(action.objectId)}`;
    case "drop":
      return `drop ${thing(action.objectId)}${action.into ? ` into ${thing(action.into)}` : ""}`;
    case "give":
      return `give ${thing(action.objectId)} to ${person(action.to)}`;
    case "say":
      return `say ${JSON.stringify(action.text)}${action.to ? ` to ${person(action.to)}` : ""}`;
    case "use": {
      const target = action.targetId;
      const on =
        target === undefined
          ? ""
          : ` on ${target.startsWith("obj:") ? thing(target) : person(target as ActorId)}`;
      return `use ${thing(action.objectId)}${on}`;
    }
    case "wait":
      return `wait ${action.minutes} min${action.activity ? ` (${action.activity})` : ""}`;
    default:
      return assertNever(action);
  }
}
