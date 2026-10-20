import type { AnimationGroup } from "@babylonjs/core/Animations/animationGroup";

// Which clip a character plays (specs 230, 242 and 251). Walking blends with what the character does standing still:
// `idle`, or a pose (`talk` while a speech bubble is up, an activity's `sit`, `fish` or `sleep`) when the model has a
// clip for it, else `idle`. Every clip fades its weight towards its target over `FADE_SECONDS`, so any change of clip is
// a cross-fade. A time scale of 0 (the game paused) freezes every clip mid-step and holds the fades where they are.

/** Animation names are asset data, so replacing a model doesn't change the controller. */
export interface AnimationNames {
  readonly idle: string;
  readonly walk: string;
  readonly walkMetresPerSecond: number;
  readonly talk?: string;
  readonly wave?: string;
  readonly "pick-up"?: string;
  readonly sit?: string;
  readonly fish?: string;
  readonly sleep?: string;
}

/** What a character does standing still (242). */
export type Pose = "idle" | "talk" | "sit" | "fish" | "sleep";

export const PLAYER_ANIMATIONS: AnimationNames = {
  idle: "idle",
  walk: "walk",
  walkMetresPerSecond: 2.5,
  talk: "interact-right",
  wave: "emote-yes",
  "pick-up": "interact-right",
};

/** Shared Kenney and reference-human clip names (238): no fishing or sleeping clip, so those stay `idle`. */
export const VILLAGER_ANIMATIONS: AnimationNames = {
  idle: "idle",
  walk: "walk",
  walkMetresPerSecond: 2.5,
  talk: "interact-right",
  sit: "sit",
};

export const FADE_SECONDS = 0.2;
/** The fastest the walk clip plays: a hurried villager (a short sim walk on a long path) takes long strides, not a blur. */
export const MAX_WALK_RATIO = 3;

export interface Animator {
  /** Actual ground speed in metres/second; a blocked character is idle. */
  update(dtSeconds: number, speed: number): void;
  /** What to do standing still. A pose the model has no clip for plays `idle`. */
  setPose(pose: Pose): void;
  /** The pose asked for last. */
  readonly pose: Pose;
  /** The clip name playing for the pose (`idle` when the model has no clip for it). */
  readonly standingClip: string;
  /** Game speed for animation: 0 freezes every clip mid-step (251), 1 plays normally. */
  setTimeScale(scale: number): void;
  readonly walkWeight: number;
  dispose(): void;
}

/** O(A) setup for A groups; O(1) work per frame for the at most three clips fading at once. Groups belong to the copy. */
export function createAnimator(groups: readonly AnimationGroup[], names: AnimationNames): Animator {
  const byName = new Map(groups.map((group) => [group.name.split(":").at(-1), group]));
  const foundIdle = byName.get(names.idle),
    foundWalk = byName.get(names.walk);
  if (!foundIdle || !foundWalk)
    throw new Error(`model needs animation clips ${names.idle} and ${names.walk}`);
  const idle: AnimationGroup = foundIdle,
    walk: AnimationGroup = foundWalk;
  for (const group of groups) group.stop();
  // Idle and walk always run (their weights blend); other clips start when they fade in and stop once faded out.
  const weights = new Map<AnimationGroup, number>([
    [idle, 1],
    [walk, 0],
  ]);
  idle.weight = 1;
  walk.weight = 0;
  idle.start(true);
  walk.start(true);
  let pose: Pose = "idle";
  let standing = idle;
  let timeScale = 1;
  let walkRatio = 1;

  function clipFor(wanted: Pose): AnimationGroup {
    const name = wanted === "idle" ? names.idle : names[wanted];
    return (name ? byName.get(name) : undefined) ?? idle;
  }

  function applyRatios() {
    for (const group of weights.keys())
      group.speedRatio = (group === walk ? walkRatio : 1) * timeScale;
  }

  return {
    get walkWeight() {
      return weights.get(walk) ?? 0;
    },
    get pose() {
      return pose;
    },
    get standingClip() {
      return standing.name.split(":").at(-1) ?? names.idle;
    },
    setPose(next) {
      pose = next;
      const clip = clipFor(next);
      if (clip === standing) return;
      standing = clip;
      if (!weights.has(clip)) {
        weights.set(clip, 0);
        clip.weight = 0;
        clip.start(true);
        clip.speedRatio = timeScale;
      }
    },
    setTimeScale(scale) {
      timeScale = Math.max(0, scale);
      applyRatios();
    },
    update(dtSeconds, speed) {
      const moving = speed > 0.02;
      walkRatio = moving ? Math.min(MAX_WALK_RATIO, speed / names.walkMetresPerSecond) : 1;
      const step = (Math.max(0, dtSeconds) * timeScale) / FADE_SECONDS;
      for (const [group, weight] of weights) {
        const target = moving ? (group === walk ? 1 : 0) : group === standing ? 1 : 0;
        const next =
          weight + Math.sign(target - weight) * Math.min(Math.abs(target - weight), step);
        group.weight = next;
        if (next === 0 && target === 0 && group !== idle && group !== walk) {
          group.stop();
          weights.delete(group);
        } else weights.set(group, next);
      }
      applyRatios();
    },
    dispose() {
      for (const group of weights.keys()) group.stop();
      weights.clear();
    },
  };
}
