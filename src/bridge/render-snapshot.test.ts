import { describe, expect, it } from "vitest";
import { npcId, objectId } from "@shared/ids";
import { startThinking } from "@sim/thinking";
import type { WorldState } from "@sim/world";
import { buildRenderSnapshot, RenderSnapshotSchema } from "./render-snapshot";
import { startingWorld } from "./starting-world";

const LOOP = { speed: 1, paused: false };

function hide(world: WorldState, id: ReturnType<typeof objectId>): WorldState {
  const object = world.objects[id];
  if (!object) throw new Error(`no object ${id}`);
  return {
    ...world,
    objects: {
      ...world.objects,
      [id]: { ...object, properties: { ...object.properties, hidden: true } },
    },
  };
}

describe("buildRenderSnapshot", () => {
  const world = startingWorld(1, "stolen-relic");
  const snapshot = buildRenderSnapshot(world, LOOP);

  it("matches its schema and stays under 20 KB for the starter village", () => {
    expect(RenderSnapshotSchema.parse(snapshot)).toEqual(snapshot);
    const bytes = new TextEncoder().encode(JSON.stringify(snapshot)).length;
    expect(bytes).toBeLessThan(20_000);
  });

  it("has every villager, sorted, and nothing from their minds", () => {
    expect(snapshot.actors.map((actor) => actor.id)).toEqual(Object.keys(world.npcs).sort());
    const text = JSON.stringify(snapshot);
    for (const word of [
      "memories",
      "knowledge",
      "secrets",
      "relationships",
      "lastThought",
      "goals",
    ]) {
      expect(text).not.toContain(word);
    }
  });

  it("shows who is thinking", () => {
    const mara = npcId("npc:mara");
    const thinking = buildRenderSnapshot(startThinking(world, mara), LOOP);
    expect(thinking.actors.find((actor) => actor.id === mara)?.thinking).toBe(true);
    expect(snapshot.actors.every((actor) => !actor.thinking)).toBe(true);
  });

  it("leaves hidden things out and keeps only visual properties", () => {
    for (const object of snapshot.objects) {
      expect(world.objects[object.id]?.properties.hidden).not.toBe(true);
      for (const name of Object.keys(object.properties)) {
        expect(["open", "lit", "wet", "broken", "dirty"]).toContain(name);
      }
    }
    const lantern = objectId("obj:lantern");
    expect(snapshot.objects.find((object) => object.id === lantern)?.properties).toEqual({
      lit: false,
    });
    const hiddenLantern = buildRenderSnapshot(hide(world, lantern), LOOP);
    expect(hiddenLantern.objects.some((object) => object.id === lantern)).toBe(false);
  });
});
