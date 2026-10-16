import type { FactId, LocationId, ObjectId } from "@shared/ids";
import { actorsAt } from "../actors";
import { appendEvent } from "../event-log";
import { learn } from "../knowledge/knowledge";
import type { PropertyName } from "../properties";
import type { WorldState } from "../world";

// A scene: something that happens at a place without any villager doing it (specs 177, 180). It is how the mystery's
// timeline and the director touch the world: one `scene` event that everyone there sees, perhaps a property change
// (from the closed vocabulary), and perhaps facts that everyone there learns by seeing it. It never moves a villager,
// never speaks for one, and never decides anything for one.

export interface Scene {
  readonly locationId: LocationId;
  readonly kind: "arrive" | "say" | "reveal";
  readonly text: string;
  readonly speaker?: string | undefined;
  readonly teaches?: readonly FactId[] | undefined;
  readonly change?:
    | {
        readonly objectId: ObjectId;
        readonly property: PropertyName;
        readonly value: boolean | number;
      }
    | undefined;
  readonly source: "timeline" | "director";
}

/**
 * Returns a new world where the scene has happened now: a `scene` event at its place, its property change made, and
 * its facts learned (source `witnessed`) by everyone there, villagers and the player alike. O(A + F) for A actors and
 * F facts taught, plus the cost of learning.
 */
export function playScene(world: WorldState, scene: Scene): WorldState {
  let next = appendEvent(world, {
    type: "scene",
    time: world.time,
    locationId: scene.locationId,
    kind: scene.kind,
    text: scene.text,
    ...(scene.speaker ? { speaker: scene.speaker } : {}),
    source: scene.source,
  });
  if (scene.change) {
    const { objectId, property, value } = scene.change;
    const object = next.objects[objectId];
    if (object) {
      next = {
        ...next,
        objects: {
          ...next.objects,
          [objectId]: { ...object, properties: { ...object.properties, [property]: value } },
        },
      };
    }
  }
  for (const actor of actorsAt(next, scene.locationId)) {
    for (const fact of scene.teaches ?? []) next = learn(next, actor.id, fact, "witnessed");
  }
  return next;
}
