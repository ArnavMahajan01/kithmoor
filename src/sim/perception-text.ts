import type { LocationId, ObjectId } from "@shared/ids";
import { entriesOf } from "@shared/records";
import { IDLE_ACTIVITY, PLAYER, type ActorId } from "./actors";
import { formatTime } from "./clock";
import type { NpcProfile } from "./npc-profile";
import type { Perception } from "./perception";
import type { WorldState } from "./world";

// Turns a Perception into a few short plain-text lines for a prompt. Display names only, never raw ids.
// No memories or goals here; the minds phase adds those around this text.

/** How the player is named to villagers. */
export const PLAYER_DISPLAY_NAME = "the newcomer";

/** Display names for every id a perception can mention. */
export interface NameLookup {
  readonly locations: Readonly<Record<LocationId, string>>;
  readonly objects: Readonly<Record<ObjectId, string>>;
  readonly actors: Readonly<Partial<Record<ActorId, string>>>;
}

/**
 * Builds the name lookup for a world. Villager names come from their profiles (they are not in world state).
 * Time O(L + N + V), space O(L + N + V) for locations, objects, and villagers.
 */
export function buildNames(
  world: Pick<WorldState, "graph" | "objects">,
  villagers: readonly Pick<NpcProfile, "id" | "name">[],
): NameLookup {
  const locations: Record<LocationId, string> = {};
  for (const [id, location] of entriesOf(world.graph.locations)) locations[id] = location.name;
  const objects: Record<ObjectId, string> = {};
  for (const [id, object] of entriesOf(world.objects)) objects[id] = object.name;
  const actors: Partial<Record<ActorId, string>> = { [PLAYER]: PLAYER_DISPLAY_NAME };
  for (const villager of villagers) actors[villager.id] = villager.name;
  return { locations, objects, actors };
}

/** Speech is rendered JSON-escaped on one line, so a line can't add instructions on new lines or close its quotes. */
function quoteSpeech(text: string): string {
  return JSON.stringify(text);
}

/**
 * Five labelled lines (time, place, people here, things here, what you carry) plus what you heard.
 * An id with no name becomes "someone", "something", or "somewhere" instead of leaking the raw id.
 * Time O(n) in the size of the perception, space O(n).
 */
export function renderPerception(perception: Perception, names: NameLookup): string {
  const actorName = (id: ActorId) => names.actors[id] ?? "someone";
  const objectName = (id: ObjectId) => names.objects[id] ?? "something";
  const list = (items: readonly string[], none: string) =>
    items.length > 0 ? items.join(", ") : none;

  const here = perception.actorsHere.map(({ id, activity }) =>
    activity === IDLE_ACTIVITY ? actorName(id) : `${actorName(id)} (${activity})`,
  );

  const lines = [
    `Time: ${formatTime(perception.time)} (${perception.timeOfDay})`,
    `Place: ${names.locations[perception.location] ?? "somewhere"}`,
    `People here: ${list(here, "nobody")}`,
    `Things here: ${list(perception.objectsHere.map(objectName), "nothing notable")}`,
    `You carry: ${list(perception.carrying.map(objectName), "nothing")}`,
  ];

  if (perception.heard.length === 0) {
    lines.push("You heard: nothing");
  } else {
    lines.push("You heard:");
    for (const speech of perception.heard) {
      lines.push(`- ${actorName(speech.speakerId)} said ${quoteSpeech(speech.text)}`);
    }
  }
  return lines.join("\n");
}
