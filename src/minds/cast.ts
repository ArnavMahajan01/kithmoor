import type { NpcId } from "@shared/ids";
import { sortedKeys } from "@shared/records";
import type { NpcProfile } from "@sim/npc-profile";

// The fixed part of every villager: who they are. Profiles never change during a run, so they are not stored in the
// world state; the code that runs the minds is handed a cast alongside the world.

export interface Cast {
  readonly profiles: Readonly<Record<NpcId, NpcProfile>>;
}

/** Builds a cast, one profile per villager. Throws on a duplicate id, which is a mistake in the content. O(N). */
export function createCast(profiles: readonly NpcProfile[]): Cast {
  const byId: Record<NpcId, NpcProfile> = {};
  for (const profile of profiles) {
    if (byId[profile.id]) throw new Error(`Duplicate villager ${profile.id} in the cast`);
    byId[profile.id] = profile;
  }
  return { profiles: byId };
}

/** A villager's profile. Throws if there is none, since a villager without a profile is a setup bug. O(1). */
export function profileOf(cast: Cast, npcId: NpcId): NpcProfile {
  const profile = cast.profiles[npcId];
  if (!profile) throw new RangeError(`${npcId} is not in the cast`);
  return profile;
}

/** Every profile, sorted by id. Time O(N log N), space O(N). */
export function castList(cast: Cast): NpcProfile[] {
  return sortedKeys(cast.profiles).map((id) => profileOf(cast, id));
}
