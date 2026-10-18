import { describe, expect, it } from "vitest";
import { AnimationGroup } from "@babylonjs/core/Animations/animationGroup";
import { Animation } from "@babylonjs/core/Animations/animation";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { testGame } from "../test-context";
import { createAnimator, PLAYER_ANIMATIONS } from "./animator";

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
