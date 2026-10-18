import { describe, expect, it, vi } from "vitest";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { npcId, objectId } from "@shared/ids";
import { createPlayerInteraction } from "./player-interaction";

describe("interaction intent (234)", () => {
  it("selects the nearest facing target, ignores behind/far/disabled targets, and follows moving positions", () => {
    let yaw = 0,
      enabled = true;
    const system = createPlayerInteraction({ position: Vector3.Zero(), yaw: () => yaw });
    const npc = npcId("npc:tom"),
      object = objectId("obj:bucket");
    const moving = new Vector3(0, 0, 1);
    const unregister = system.register({
      id: npc,
      kind: "npc",
      position: () => moving,
      enabled: () => enabled,
    });
    system.register({ id: object, kind: "object", position: () => new Vector3(0, 0, 1.4) });
    system.register({
      id: objectId("obj:behind"),
      kind: "object",
      position: () => new Vector3(0, 0, -0.1),
    });
    const listener = vi.fn();
    const off = system.onInteract(listener);
    system.request();
    expect(listener).toHaveBeenLastCalledWith({ type: "interact", targetId: npc, kind: "npc" });
    moving.z = 2;
    system.update();
    expect(system.selected?.id).toBe(object);
    moving.z = 0.5;
    enabled = false;
    system.update();
    expect(system.selected?.id).toBe(object);
    yaw = Math.PI / 2;
    system.request();
    expect(system.selected).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
    unregister();
    off();
    system.dispose();
    expect(system.selected).toBeNull();
  });
});
