import type { NpcId } from "@shared/ids";
import { refereeCallsFor } from "@sim/referee-calls";
import type { WorldState } from "@sim/world";

// Capping what the referee costs. Each referee call is a model call, so each villager gets a few per day. The counts
// live in the world by day (referee-calls.ts), so a new day starts with none used and nothing needs resetting.

export const DEFAULT_MAX_REFEREE_CALLS_PER_NPC_PER_DAY = 6;

export interface RefereeConfig {
  /** How many times a villager's odd ideas may be judged in one day. 0 turns the referee off. */
  readonly maxRefereeCallsPerNpcPerDay: number;
}

export const DEFAULT_REFEREE_CONFIG: RefereeConfig = {
  maxRefereeCallsPerNpcPerDay: DEFAULT_MAX_REFEREE_CALLS_PER_NPC_PER_DAY,
};

/** The default config with any settings given on top. Throws if the limit is not a whole number >= 0. O(1). */
export function resolveRefereeConfig(settings: Partial<RefereeConfig> = {}): RefereeConfig {
  const config = { ...DEFAULT_REFEREE_CONFIG, ...settings };
  const limit = config.maxRefereeCallsPerNpcPerDay;
  if (!Number.isInteger(limit) || limit < 0) {
    throw new RangeError(
      `Invalid maxRefereeCallsPerNpcPerDay ${limit}: expected a whole number >= 0`,
    );
  }
  return config;
}

/** How many more referee calls `npcId` may use today (the world's current day). Never below 0. O(1). */
export function refereeCallsLeft(world: WorldState, npcId: NpcId, config: RefereeConfig): number {
  const used = refereeCallsFor(world, world.time.day, npcId);
  return Math.max(0, config.maxRefereeCallsPerNpcPerDay - used);
}
