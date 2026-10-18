import { describe, expect, it, vi } from "vitest";
import { TargetCamera } from "@babylonjs/core/Cameras/targetCamera";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { testGame } from "../test-context";
import { createPlayerController, PLAYER_SPEED } from "./player-controller";

describe("player controller (231)", () => {
  it("moves relative to a rotated camera with even speed and smooth shortest-angle turns", () => {
    const game = testGame();
    try {
      const root = new TransformNode("player", game.context.scene);
      const camera = new TargetCamera("camera", new Vector3(-5, 5, 0), game.context.scene);
      camera.setTarget(Vector3.Zero());
      let move = { x: 0, y: 1 };
      const update = vi.fn();
      const controller = createPlayerController({
        player: {
          root,
          position: root.position,
          meshes: [],
          animator: null,
          update,
          dispose: () => {},
        },
        camera,
        navmesh: { moveAlong: (_from, wanted) => wanted },
      });
      controller.update(0.1, { ...move, interact: false });
      expect(root.position.x).toBeCloseTo(PLAYER_SPEED * 0.1);
      expect(root.position.z).toBeCloseTo(0);
      expect(root.rotation.y).toBeGreaterThan(0);
      expect(root.rotation.y).toBeLessThan(Math.PI / 2);
      move = { x: Math.SQRT1_2, y: Math.SQRT1_2 };
      const before = root.position.clone();
      controller.update(0.1, { ...move, interact: false });
      expect(Vector3.Distance(before, root.position)).toBeCloseTo(PLAYER_SPEED * 0.1);
      move = { x: 0, y: 0 };
      controller.update(0.1, { ...move, interact: false });
      expect(update).toHaveBeenLastCalledWith(0.1, 0);
    } finally {
      game.dispose();
    }
  });
});

it("accepts an injected analog input sample and uses actual blocked speed (236)", () => {
  const game = testGame();
  try {
    const root = new TransformNode("player", game.context.scene);
    const camera = new TargetCamera("camera", new Vector3(0, 5, -5), game.context.scene);
    camera.setTarget(Vector3.Zero());
    const update = vi.fn();
    let blocked = false;
    const controller = createPlayerController({
      player: {
        root,
        position: root.position,
        meshes: [],
        animator: null,
        update,
        dispose: () => {},
      },
      camera,
      navmesh: { moveAlong: (from, wanted) => (blocked ? from : wanted) },
    });
    controller.update(0.1, { x: 0, y: 0.5, interact: false });
    expect(root.position.z).toBeCloseTo(0.125);
    expect(update).toHaveBeenLastCalledWith(0.1, 1.25);
    blocked = true;
    controller.update(1, { x: 0, y: 1, interact: true });
    expect(root.position.z).toBeCloseTo(0.125);
    expect(update).toHaveBeenLastCalledWith(0.1, 0);
  } finally {
    game.dispose();
  }
});
