import { describe, expect, it } from "vitest";
import { locationId } from "@shared/ids";
import { ToWorkerSchema } from "@bridge/protocol";
import { ActionSchema } from "../actions/types";
import { starterWorld } from "../test-world";
import { checkInvariants } from "../invariants";
import { tick } from "../scheduler";
import { applyPlayerCommand, startPlayerConversation } from "./commands";
import { activeConversationOf } from "../conversation/session";
import { TOM } from "../conversation/test-support";

const chapel = locationId("loc:chapel"),
  farm = locationId("loc:farm");
describe("setPlayerLocation (233)", () => {
  it("is checked by the bridge but cannot be an NPC primitive", () => {
    const command = { type: "setPlayerLocation", locationId: chapel };
    expect(ToWorkerSchema.safeParse({ type: "command", command }).success).toBe(true);
    expect(ActionSchema.safeParse(command).success).toBe(false);
    expect(
      ToWorkerSchema.safeParse({ type: "command", command: { ...command, locationId: "chapel" } })
        .success,
    ).toBe(false);
  });
  it("arrives at any existing location immediately, clears a pending walk, and cannot later snap back", () => {
    const world = starterWorld();
    const walking = applyPlayerCommand(world, { type: "move_to", to: chapel }).world;
    const moved = applyPlayerCommand(walking, { type: "setPlayerLocation", locationId: farm });
    expect(moved.rejection).toBeNull();
    expect(moved.world.player.location).toBe(farm);
    expect(moved.world.player.pending).toBeNull();
    expect(moved.world.player.busyUntil).toBeNull();
    expect(moved.world.time).toEqual(world.time);
    expect(moved.events.map((event) => event.type)).toEqual(["moved", "arrived"]);
    expect(tick(moved.world, 60).player.location).toBe(farm);
    expect(checkInvariants(moved.world)).toEqual([]);
    expect(
      applyPlayerCommand(moved.world, { type: "setPlayerLocation", locationId: farm }).events,
    ).toEqual([]);
    expect(
      applyPlayerCommand(world, {
        type: "setPlayerLocation",
        locationId: locationId("loc:missing"),
      }).rejection?.code,
    ).toBe("unknown_place");
  });
  it("ends the player's conversation when walking away", () => {
    let world = starterWorld();
    world = { ...world, player: { ...world.player, location: world.npcs[TOM]!.location } };
    const started = startPlayerConversation(world, TOM);
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    const to = world.player.location === farm ? chapel : farm;
    const moved = applyPlayerCommand(started.value.world, {
      type: "setPlayerLocation",
      locationId: to,
    });
    expect(activeConversationOf(moved.world, "player")).toBeUndefined();
    expect(
      moved.events.some((event) => event.type === "conversation_ended" && event.reason === "left"),
    ).toBe(true);
    expect(checkInvariants(moved.world)).toEqual([]);
  });
});
