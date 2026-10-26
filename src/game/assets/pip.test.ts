import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { expect, it } from "vitest";
import { loadGlbFile } from "../map/test-village";
it("loads Pip at child stature with the existing walking and talking clips intact", async () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    const model = await loadGlbFile(scene, "assets/art/characters/villager-pip.glb");
    model.addAllToScene();
    const root = model.meshes.find(mesh => mesh.name === "__root__")!;
    const bounds = root.getHierarchyBoundingVectors(true);
    expect(bounds.max.y - bounds.min.y).toBeGreaterThan(1.2);
    expect(bounds.max.y - bounds.min.y).toBeLessThan(1.3);
    expect(model.animationGroups.map(group => group.name)).toEqual(expect.arrayContaining(["idle", "walk", "interact-right"]));
    expect(model.skeletons.length).toBeGreaterThan(0);
    model.dispose();
  } finally {scene.dispose();engine.dispose();}
});
