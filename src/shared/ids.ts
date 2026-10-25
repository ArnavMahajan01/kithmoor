import type { FilterCounterKey } from "./filter-counts";
// Branded string IDs so actors, objects, and locations can't be mixed up at compile time.
// Format: `<prefix>:<name>`, where name is lowercase letters, digits, `_`, or `-` (e.g. `npc:mara`, `mem:12`).
// No UUIDs or timestamps: runtime IDs come from counters so runs stay deterministic.

declare const brand: unique symbol;
type Branded<P extends string, B extends string> = `${P}:${string}` & { readonly [brand]: B };

export type NpcId = Branded<"npc", "NpcId">;
export type ObjectId = Branded<"obj", "ObjectId">;
export type LocationId = Branded<"loc", "LocationId">;
export type FactId = Branded<"fact", "FactId">;
export type MemoryId = Branded<"mem", "MemoryId">;
export type EventId = Branded<"evt", "EventId">;
export type ConversationId = Branded<"conv", "ConversationId">;
export type RumorId = Branded<"rumor", "RumorId">;

interface IdByPrefix {
  npc: NpcId;
  obj: ObjectId;
  loc: LocationId;
  fact: FactId;
  mem: MemoryId;
  evt: EventId;
  conv: ConversationId;
  rumor: RumorId;
}

export type IdPrefix = keyof IdByPrefix;
export type IdOf<P extends IdPrefix> = IdByPrefix[P];

const NAME_PATTERN = /^[a-z0-9][a-z0-9_-]*$/;

export function isId<P extends IdPrefix>(prefix: P, value: string): value is IdOf<P> {
  const head = `${prefix}:`;
  return value.startsWith(head) && NAME_PATTERN.test(value.slice(head.length));
}

function makeId<P extends IdPrefix>(prefix: P, value: string): IdOf<P> {
  if (!isId(prefix, value)) {
    throw new TypeError(`Invalid ${prefix} id "${value}": expected "${prefix}:<name>"`);
  }
  return value;
}

export const npcId = (value: string): NpcId => makeId("npc", value);
export const objectId = (value: string): ObjectId => makeId("obj", value);
export const locationId = (value: string): LocationId => makeId("loc", value);
export const factId = (value: string): FactId => makeId("fact", value);
export const memoryId = (value: string): MemoryId => makeId("mem", value);
export const eventId = (value: string): EventId => makeId("evt", value);
export const conversationId = (value: string): ConversationId => makeId("conv", value);
export const rumorId = (value: string): RumorId => makeId("rumor", value);

/** Last number handed out per prefix. Plain data, saved with the world. */
export type IdCounters = Readonly<Partial<Record<IdPrefix | FilterCounterKey, number>>>;

/** Returns the next runtime ID for a prefix and the updated counters. Pure: never mutates `counters`. */
export function nextId<P extends IdPrefix>(
  prefix: P,
  counters: IdCounters,
): { id: IdOf<P>; counters: IdCounters } {
  const n = (counters[prefix] ?? 0) + 1;
  return { id: `${prefix}:${n}` as IdOf<P>, counters: { ...counters, [prefix]: n } };
}
