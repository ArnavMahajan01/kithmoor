import { nextId, type EventId, type LocationId } from "@shared/ids";
import type { ActorId } from "./actors";
import { compareTime, type GameTime } from "./clock";
import type { NewEvent, WorldEvent } from "./events";
import type { WorldState } from "./world";

// The event log: append events and ask for the ones you need. Events are kept oldest first and in time order,
// so queries can jump straight to the first event at or after a time. The log is capped; older events are
// dropped because memories (not the log) keep what matters.

/** The one place to change how many events are kept in memory. */
export const EVENT_LOG_CONFIG = {
  maxEvents: 2000,
} as const;

type EventLogWorld = Pick<WorldState, "events" | "counters">;

/**
 * Returns a new world with the event added, an id of the form `evt:N` taken from the counters, and the oldest
 * events dropped if the log is over `maxEvents`. An event can't be older than the one before it.
 * Time O(M) for M kept events, because the log is copied to keep the world unchanged; M is capped, so this is
 * constant per event. Space O(M).
 */
export function appendEvent<W extends EventLogWorld>(
  world: W,
  event: NewEvent,
  maxEvents: number = EVENT_LOG_CONFIG.maxEvents,
): W {
  if (!Number.isInteger(maxEvents) || maxEvents < 1) {
    throw new RangeError(`maxEvents must be a whole number >= 1, got ${maxEvents}`);
  }
  const last = world.events.at(-1);
  if (last && compareTime(event.time, last.time) < 0) {
    throw new RangeError(`Events can't go back in time: ${last.id} is later than the new event`);
  }
  const { id, counters } = nextId("evt", world.counters);
  const kept = world.events.slice(Math.max(0, world.events.length - maxEvents + 1));
  kept.push({ ...event, id });
  return { ...world, events: kept, counters };
}

/** Index of the first event at or after `since`, or the length if there is none. Time O(log M). */
function firstIndexAtOrAfter(events: readonly WorldEvent[], since: GameTime): number {
  let low = 0;
  let high = events.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    const event = events[middle];
    if (event && compareTime(event.time, since) < 0) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** Events from `since` onward (inclusive), in time order. Time O(log M + K) for K results. */
export function eventsSince(world: Pick<WorldState, "events">, since: GameTime): WorldEvent[] {
  return world.events.slice(firstIndexAtOrAfter(world.events, since));
}

/** Events at a location from `since` onward, in time order. Time O(log M + K), K events since `since`. */
export function eventsAt(
  world: Pick<WorldState, "events">,
  locationId: LocationId,
  since: GameTime,
): WorldEvent[] {
  return eventsSince(world, since).filter((event) => event.locationId === locationId);
}

/** Events caused by an actor from `since` onward, in time order. Time O(log M + K), K events since `since`. */
export function eventsBy(
  world: Pick<WorldState, "events">,
  actorId: ActorId,
  since: GameTime,
): WorldEvent[] {
  return eventsSince(world, since).filter((event) => event.actorId === actorId);
}

/** The number in an event id: `evt:12` is 12. Runtime ids come from counters, so this is always a whole number. */
export function eventNumber(id: EventId): number {
  const number = Number(id.slice("evt:".length));
  if (!Number.isInteger(number) || number < 0) throw new RangeError(`Event id ${id} has no number`);
  return number;
}

/**
 * Events numbered higher than `number`, oldest first. Event numbers only go up as events are appended, so this
 * jumps straight to the first one by binary search. Time O(log M + K) for K results.
 */
export function eventsAfter(world: Pick<WorldState, "events">, number: number): WorldEvent[] {
  let low = 0;
  let high = world.events.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    const event = world.events[middle];
    if (event && eventNumber(event.id) <= number) low = middle + 1;
    else high = middle;
  }
  return world.events.slice(low);
}
