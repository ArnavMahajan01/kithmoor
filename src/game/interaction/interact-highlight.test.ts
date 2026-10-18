import { expect, it } from "vitest";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { npcId } from "@shared/ids";
import { testGame } from "../test-context";
import { createInteractHighlight } from "./interact-highlight";
import { createPlayerInteraction } from "./player-interaction";

it("marks the current live target, hides when out of range, respects reduced motion and cleans up (235)", () => {
  const game = testGame();
  try {
    let reduced = false;
    const p = new Vector3(0, 0, 1);
    const interaction = createPlayerInteraction({ position: Vector3.Zero(), yaw: () => 0 });
    interaction.register({ id: npcId("npc:tom"), kind: "npc", position: () => p });
    const { scene } = game.context;
    const before = { meshes: scene.meshes.length, materials: scene.materials.length };
    const highlight = createInteractHighlight(scene, () => reduced);
    interaction.update();
    highlight.update(0.1, interaction.selected);
    expect(highlight.marker.isEnabled()).toBe(true);
    expect(highlight.marker.position.z).toBe(1);
    const bob = highlight.marker.position.y;
    highlight.update(0.1, interaction.selected);
    expect(highlight.marker.position.y).not.toBe(bob);
    reduced = true;
    highlight.update(0.1, interaction.selected);
    expect(highlight.marker.position.y).toBeCloseTo(1.9);
    p.x = 0.1;
    interaction.update();
    highlight.update(0.1, interaction.selected);
    expect(highlight.marker.position.x).toBeCloseTo(0.1);
    p.z = 3;
    interaction.update();
    highlight.update(0.1, interaction.selected);
    expect(highlight.marker.isEnabled()).toBe(false);
    highlight.dispose();
    interaction.dispose();
    expect(scene.meshes.length).toBe(before.meshes);
    expect(scene.materials.length).toBe(before.materials);
  } finally {
    game.dispose();
  }
});
