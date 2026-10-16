import { hashText } from "@shared/hash";
import { compareStrings } from "@shared/records";
import type { WorldState } from "./world";

// A cheap fingerprint of a whole world (spec 194), for checking that two runs ended the same way (a replay, a rerun with
// the same seed) without comparing everything. Not secure and not meant to be: two different worlds could in theory
// hash the same, but in practice a run that diverges at all gets a different hash.

/**
 * JSON with every object's keys in sorted order, so two worlds holding the same data give the same text whatever
 * order their keys were added in. `undefined` fields are left out, as `JSON.stringify` does. Time O(size · log keys).
 */
export function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, inner: unknown) => {
    if (inner === null || typeof inner !== "object" || Array.isArray(inner)) return inner;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(inner).sort(compareStrings)) {
      sorted[key] = (inner as Record<string, unknown>)[key];
    }
    return sorted;
  });
}

/** The world's fingerprint: 14 hex characters. Equal worlds always hash the same. Time O(size of the world). */
export function hashWorld(world: WorldState): string {
  return hashText(stableJson(world));
}
