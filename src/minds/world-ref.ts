import type { WorldState } from "@sim/world";

// A handle on the live world for minds work that waits on the model (spec 201). In the game the world keeps moving
// while a call is out: the worker ticks it every 100 ms. So an async step reads the world through the handle after
// every await and writes its result back straight away, in one synchronous stretch, instead of returning a world that
// was copied before the wait and would undo every tick since. The world itself stays immutable; only the handle moves.
//
// The harness and tests, where nothing else changes the world during a call, use the plain `(world) => world` forms
// (`runMindStep` and the others), which wrap the `...On(ref)` forms with a private handle. Both give the same world.

export interface WorldRef {
  get(): WorldState;
  set(world: WorldState): void;
}

/** A handle holding `world`, for a caller that owns the world alone. O(1). */
export function worldRef(world: WorldState): WorldRef {
  let current = world;
  return {
    get: () => current,
    set: (next) => {
      current = next;
    },
  };
}

/** Runs an `...On(ref)` step on a world nobody else changes and returns the world it leaves. */
export async function onPrivateWorld(
  world: WorldState,
  step: (ref: WorldRef) => Promise<void>,
): Promise<WorldState> {
  const ref = worldRef(world);
  await step(ref);
  return ref.get();
}
