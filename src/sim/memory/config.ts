// Every tuning number for villager memory in one place.

export const MEMORY_CONFIG = {
  /** The most memories a villager keeps; over it, the least useful are dropped (prune.ts). */
  maxMemoriesPerNpc: 400,
  /** Recency is multiplied by this for every game hour that passes, so a memory from now scores 1 (recency.ts). */
  recencyDecayPerHour: 0.995,
  /** The same observation again within this many minutes of the last one is merged into it (observe.ts). */
  dedupeWindowMinutes: 60,
  /** How many source events a merged observation keeps, newest last. */
  maxSourceEvents: 10,
} as const;
