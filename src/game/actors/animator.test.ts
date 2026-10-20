import { describe, expect, it } from "vitest";
import { AnimationGroup } from "@babylonjs/core/Animations/animationGroup";
import { Animation } from "@babylonjs/core/Animations/animation";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { testGame } from "../test-context";
import { createAnimator, MAX_WALK_RATIO, PLAYER_ANIMATIONS, VILLAGER_ANIMATIONS } from "./animator";

describe("idle/walk blending (230)", () => {
  it("cross-fades continuously, reverses mid-fade, and scales gait to ground speed", () => {
    const game = testGame();
    try {
      const node = new TransformNode("body", game.context.scene);
      const groups = ["idle", "walk"].map((name) => {
        const group = new AnimationGroup(`player:${name}`, game.context.scene);
        const animation = new Animation(name, "rotation.y", 30, Animation.ANIMATIONTYPE_FLOAT);
        animation.setKeys([
          { frame: 0, value: 0 },
          { frame: 30, value: 1 },
        ]);
        group.addTargetedAnimation(animation, node);
        return group;
      });
      const animator = createAnimator(groups, PLAYER_ANIMATIONS);
      animator.update(0.1, 1.25);
      expect(animator.walkWeight).toBeCloseTo(0.5);
      expect(groups[1]!.speedRatio).toBeCloseTo(0.5);
      expect(groups[0]!.weight).toBeCloseTo(0.5);
      expect(groups[1]!.animatables[0]!.weight).toBeCloseTo(0.5);
      expect(groups[0]!.weight + groups[1]!.weight).toBeCloseTo(1);
      animator.update(0.05, 0);
      expect(animator.walkWeight).toBeCloseTo(0.25);
      animator.update(0.2, 0);
      expect(animator.walkWeight).toBe(0);
      animator.update(0.2, 2.5);
      expect(animator.walkWeight).toBe(1);
      animator.dispose();
      expect(groups.every((group) => !group.isPlaying)).toBe(true);
    } finally {
      game.dispose();
    }
  });
});

describe("villager clips, poses and pause (242, 251)", () => {
  function clips(game: ReturnType<typeof testGame>, names: string[]) {
    const node = new TransformNode("body", game.context.scene);
    return names.map((name) => {
      const group = new AnimationGroup(`npc:mara:${name}`, game.context.scene);
      const animation = new Animation(name, "rotation.y", 30, Animation.ANIMATIONTYPE_FLOAT);
      animation.setKeys([
        { frame: 0, value: 0 },
        { frame: 30, value: 1 },
      ]);
      group.addTargetedAnimation(animation, node);
      return group;
    });
  }

  it("cross-fades to a pose the model has, falls back to idle for one it lacks, and stops faded-out clips", () => {
    const game = testGame();
    try {
      const [idle, walk, sit, talk] = clips(game, ["idle", "walk", "sit", "interact-right"]);
      const animator = createAnimator([idle!, walk!, sit!, talk!], VILLAGER_ANIMATIONS);
      animator.setPose("sit");
      expect(animator.standingClip).toBe("sit");
      expect(sit!.isPlaying).toBe(true);
      animator.update(0.1, 0);
      expect(sit!.weight).toBeCloseTo(0.5);
      expect(idle!.weight).toBeCloseTo(0.5);
      animator.update(0.1, 0);
      expect(sit!.weight).toBe(1);
      // No fishing clip in the pack: fishing stands idle.
      animator.setPose("fish");
      expect(animator.pose).toBe("fish");
      expect(animator.standingClip).toBe("idle");
      animator.update(0.2, 0);
      expect(idle!.weight).toBe(1);
      expect(sit!.isPlaying).toBe(false);
      animator.setPose("talk");
      animator.update(0.2, 0);
      expect(talk!.weight).toBe(1);
      // Walking wins over any pose; a hurried walk is capped.
      animator.update(0.2, 20);
      expect(animator.walkWeight).toBe(1);
      expect(talk!.weight).toBe(0);
      expect(walk!.speedRatio).toBe(MAX_WALK_RATIO);
      animator.dispose();
    } finally {
      game.dispose();
    }
  });

  it("freezes every clip mid-step and holds the fades while paused", () => {
    const game = testGame();
    try {
      const [idle, walk] = clips(game, ["idle", "walk"]);
      const animator = createAnimator([idle!, walk!], VILLAGER_ANIMATIONS);
      animator.update(0.1, 2.5);
      const weight = animator.walkWeight;
      animator.setTimeScale(0);
      animator.update(0.5, 0);
      expect(animator.walkWeight).toBe(weight);
      expect(idle!.speedRatio).toBe(0);
      expect(walk!.speedRatio).toBe(0);
      expect(walk!.isPlaying).toBe(true);
      animator.setTimeScale(1);
      animator.update(0.1, 2.5);
      expect(walk!.speedRatio).toBe(1);
      expect(animator.walkWeight).toBeGreaterThan(weight);
      animator.dispose();
    } finally {
      game.dispose();
    }
  });
});
