import { it, expect } from "vitest";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { loadGlbFile } from "../map/test-village";
import { attachToHand } from "./held-items";

it("attaches the rod to Tom's real animated hand and detects the icon fallback", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  const model = await loadGlbFile(scene, "assets/art/characters/reference-humans/woodcutter.glb");
  const entries = model.instantiateModelsToScene((name) => `npc:tom:${name}`);
  const root = new TransformNode("tom", scene);
  for (const node of entries.rootNodes) node.parent = root;
  const item = new TransformNode("rod", scene);
  expect(
    attachToHand(item, {
      root,
      meshes: root.getChildMeshes(),
      modelKey: "villager-tom",
      opacity: 1,
    }),
  ).toBe(true);
  expect(item.parent?.name).toContain("hand_r");
  const unknown = new TransformNode("no-hand", scene);
  expect(
    attachToHand(new TransformNode("fallback", scene), {
      root: unknown,
      meshes: [],
      modelKey: "unknown",
      opacity: 1,
    }),
  ).toBe(false);
  entries.dispose();
  model.dispose();
  scene.dispose();
  engine.dispose();
});
