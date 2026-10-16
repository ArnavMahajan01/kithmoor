import { z } from "zod";
import type { NpcId } from "@shared/ids";
import { compareStrings } from "@shared/records";
import { PLAYER, type ActorId } from "./actors";
import type { NpcProfile } from "./npc-profile";
import type { WorldState } from "./world";

// How each villager feels about everyone else: how far they trust them, how much they like them, and a short note in
// their own words. Every villager has an entry for every other villager and for the player from the start. Numbers
// change only through the rules here (a gift, a lie, help) and small nudges from the villager's nightly reflection;
// prompts only ever see them as words (minds/prompts/blocks/relationships.ts).

export const RELATIONSHIP_MIN = -10;
export const RELATIONSHIP_MAX = 10;
export const RELATIONSHIP_NOTE_MAX_CHARS = 120;

const score = z.number().int().min(RELATIONSHIP_MIN).max(RELATIONSHIP_MAX);

export const RelationshipSchema = z.strictObject({
  /** -10 (would never believe them) to 10 (would trust them with anything). */
  trust: score,
  /** -10 (can't stand them) to 10 (dear to them). */
  affection: score,
  /** A short note in the villager's own words, such as "Drinks too much but means well". May be empty. */
  note: z.string().trim().max(RELATIONSHIP_NOTE_MAX_CHARS),
});

export type Relationship = z.infer<typeof RelationshipSchema>;

/** How a villager feels about each person, by actor id (other villagers and `player`). */
export type RelationshipsOf = Readonly<Partial<Record<ActorId, Relationship>>>;

/** Every villager's feelings, by villager id. */
export type Relationships = Readonly<Partial<Record<NpcId, RelationshipsOf>>>;

export const NEUTRAL_RELATIONSHIP: Relationship = { trust: 0, affection: 0, note: "" };

/** How every villager sees the player before they have met: a stranger (spec 139). */
export const PLAYER_START_RELATIONSHIP: Relationship = {
  trust: 0,
  affection: 0,
  note: "A stranger who has just arrived in the village.",
};

/** A change to how one villager feels about someone. Missing parts stay as they are. */
export interface RelationshipChange {
  readonly trust?: number | undefined;
  readonly affection?: number | undefined;
  readonly note?: string | undefined;
}

/** The fixed changes code makes for things that happen (spec 137). */
export const RELATIONSHIP_RULES = {
  /** They gave this villager something. */
  gift: { affection: 2 },
  /** This villager found out they lied (the knowledge phase reports this). */
  lied: { trust: -3 },
  /** They accused this villager of the crime, wrongly (spec 182). */
  falsely_accused: { trust: -4 },
  /** They helped this villager (reported by whatever recognises help). */
  helped: { trust: 1, affection: 1 },
} as const satisfies Record<string, RelationshipChange>;

export type RelationshipRule = keyof typeof RELATIONSHIP_RULES;

/**
 * Starting relationships from the cast: each villager towards every other villager and the player, taken from their
 * profile's `relationships` where it says, neutral otherwise (the player: a stranger). Unknown targets in a profile
 * are left out here and reported by `relationshipProblems`. Time O(N² ) for N villagers (the cast is small), space the
 * same.
 */
export function createRelationships(profiles: readonly NpcProfile[]): Relationships {
  const all: Partial<Record<NpcId, RelationshipsOf>> = {};
  for (const profile of profiles) {
    const own: Partial<Record<ActorId, Relationship>> = {};
    for (const other of profiles) {
      if (other.id === profile.id) continue;
      own[other.id] = { ...(profile.relationships?.[other.id] ?? NEUTRAL_RELATIONSHIP) };
    }
    own[PLAYER] = { ...(profile.relationships?.[PLAYER] ?? PLAYER_START_RELATIONSHIP) };
    all[profile.id] = own;
  }
  return all;
}

/** Problems with the relationships written in profiles: a target who is not in the cast, or oneself. O(N + R). */
export function relationshipProblems(profiles: readonly NpcProfile[]): string[] {
  const ids = new Set<string>(profiles.map((profile) => profile.id));
  const problems: string[] = [];
  for (const profile of profiles) {
    for (const target of Object.keys(profile.relationships ?? {}).sort(compareStrings)) {
      if (target === profile.id) problems.push(`${profile.id} has a relationship with themselves`);
      else if (target !== PLAYER && !ids.has(target)) {
        problems.push(`${profile.id} has a relationship with unknown ${target}`);
      }
    }
  }
  return problems;
}

/** How `npcId` feels about `target`; neutral if there is no entry. O(1). */
export function relationshipOf(
  world: Pick<WorldState, "relationships">,
  npcId: NpcId,
  target: ActorId,
): Relationship {
  return world.relationships[npcId]?.[target] ?? NEUTRAL_RELATIONSHIP;
}

const clampScore = (value: number): number =>
  Math.min(RELATIONSHIP_MAX, Math.max(RELATIONSHIP_MIN, Math.round(value)));

/**
 * Returns a new world with `npcId`'s feelings about `target` changed: `trust` and `affection` are added (rounded, then
 * kept within -10–10), and `note` replaces the note (trimmed and cut to the limit). Throws if `npcId` is not a villager
 * or `target` is themselves, which are bugs in the caller. O(N) for N villagers (records are copied).
 */
export function adjustRelationship(
  world: WorldState,
  npcId: NpcId,
  target: ActorId,
  change: RelationshipChange,
): WorldState {
  if (!world.npcs[npcId]) throw new RangeError(`Unknown villager ${npcId}`);
  if (target === npcId) throw new RangeError(`${npcId} can't have a relationship with themselves`);
  const before = relationshipOf(world, npcId, target);
  const after: Relationship = {
    trust: clampScore(before.trust + (change.trust ?? 0)),
    affection: clampScore(before.affection + (change.affection ?? 0)),
    note:
      change.note === undefined
        ? before.note
        : change.note.trim().slice(0, RELATIONSHIP_NOTE_MAX_CHARS).trim(),
  };
  return {
    ...world,
    relationships: {
      ...world.relationships,
      [npcId]: { ...world.relationships[npcId], [target]: after },
    },
  };
}

/** Applies one of `RELATIONSHIP_RULES`: how `npcId` now feels about `target`. O(N). */
export function applyRelationshipRule(
  world: WorldState,
  npcId: NpcId,
  target: ActorId,
  rule: RelationshipRule,
): WorldState {
  return adjustRelationship(world, npcId, target, RELATIONSHIP_RULES[rule]);
}
