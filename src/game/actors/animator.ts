import type { AnimationGroup } from "@babylonjs/core/Animations/animationGroup";

/** Animation names are asset data, so replacing a model doesn't change the controller. */
export interface AnimationNames {
  readonly idle: string;
  readonly walk: string;
  readonly walkMetresPerSecond: number;
  readonly talk?: string;
  readonly wave?: string;
  readonly "pick-up"?: string;
}

export const PLAYER_ANIMATIONS: AnimationNames = {
  idle: "idle",
  walk: "walk",
  walkMetresPerSecond: 2.5,
  talk: "interact-right",
  wave: "emote-yes",
  "pick-up": "interact-right",
};
export const FADE_SECONDS = 0.2;

export interface Animator {
  /** Actual ground speed in metres/second; a blocked player is idle. */
  update(dtSeconds: number, speed: number): void;
  readonly walkWeight: number;
  dispose(): void;
}

/** O(A) setup for A groups; two clips and O(1) work per frame. Groups belong to the actor copy. */
export function createAnimator(groups: readonly AnimationGroup[], names: AnimationNames): Animator {
  const byName = new Map(groups.map((group) => [group.name.split(":").at(-1), group]));
  const idle = byName.get(names.idle),
    walk = byName.get(names.walk);
  if (!idle || !walk)
    throw new Error(`model needs animation clips ${names.idle} and ${names.walk}`);
  for (const group of groups) group.stop();
  idle.weight = 1;
  walk.weight = 0;
  idle.start(true);
  walk.start(true);
  let weight = 0;
  return {
    get walkWeight() {
      return weight;
    },
    update(dtSeconds, speed) {
      const target = speed > 0.02 ? 1 : 0;
      const step = Math.max(0, dtSeconds) / FADE_SECONDS;
      weight += Math.sign(target - weight) * Math.min(Math.abs(target - weight), step);
      idle.weight = 1 - weight;
      walk.weight = weight;
      walk.speedRatio = speed > 0.02 ? speed / names.walkMetresPerSecond : 1;
    },
    dispose() {
      idle.stop();
      walk.stop();
    },
  };
}
