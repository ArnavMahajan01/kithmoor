import { isDevBuild } from "@shared/env";
import type { WorldState } from "./world";

// A safe copy of the world for readers (renderer, harness, saves). The copy shares nothing with the live world,
// so a reader can't change the simulation by accident. In dev it is also frozen, so a reader that tries to
// change it fails loudly instead of silently corrupting a copy.

export interface SnapshotOptions {
  /** Freeze the copy. Defaults to on in dev builds and tests, off in production. */
  readonly freeze?: boolean;
}

/** Freezes a value and everything inside it. For plain data only. Time O(N), space O(depth). */
export function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const inner of Object.values(value)) deepFreeze(inner);
  }
  return value;
}

/** A deep copy of the world, frozen in dev and plain in production. Time O(N), space O(N). */
export function snapshotWorld(world: WorldState, options: SnapshotOptions = {}): WorldState {
  const copy = structuredClone(world);
  return (options.freeze ?? isDevBuild()) ? deepFreeze(copy) : copy;
}
