import { expect, it, vi } from "vitest";
import { createQueuedBrain } from "@brain/queue";
import { createMockBrain } from "@brain/adapters/mock";
import { ok } from "@shared/result";
import { locationId } from "@shared/ids";
import { checkInvariants } from "@sim/invariants";
import { cast, world, moveNpc, tom, mara, elda, decision } from "../test-support";
import { runMindStep } from "../mind-loop";
import { nearbyLocations, npcPriority } from "./distance";

it("classifies same and adjacent places as near, and reclassifies when the player moves", () => {
  const initial = world();
  const square = initial.player.location;
  const placed = moveNpc(
    moveNpc(moveNpc(initial, tom, square), elda, locationId("loc:chapel")),
    mara,
    locationId("loc:forest-edge"),
  );
  const near = nearbyLocations(placed);
  expect(npcPriority(placed, tom, near)).toBe("near");
  expect(npcPriority(placed, elda, near)).toBe("near");
  expect(npcPriority(placed, mara, near)).toBe("far");
  const moved = {
    ...placed,
    player: { ...placed.player, location: locationId("loc:forest-edge") },
  };
  expect(npcPriority(moved, mara)).toBe("near");
  expect(npcPriority(moved, tom)).toBe("far");
});
it("queues nearby decisions ahead of distant ones while applying answers in stable villager order", async () => {
  let initial = world();
  initial = moveNpc(
    moveNpc(initial, tom, initial.player.location),
    mara,
    locationId("loc:forest-edge"),
  );
  const priorities: string[] = [];
  const mock = createMockBrain(() => decision());
  const brain = createQueuedBrain({
    think: (request) => {
      priorities.push(request.priority);
      return mock.think(request);
    },
  });
  let release: (() => void) | undefined;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  const blocker = brain.run({
    priority: "background",
    start: async () => {
      await hold;
      return ok(true);
    },
  });
  const pending = runMindStep(initial, brain, { cast });
  await vi.waitFor(() => expect(brain.stats().queued).toMatchObject({ near: 1, far: 2 }));
  release?.();
  await blocker;
  const result = await pending;
  expect(priorities).toEqual(["near", "far", "far"]);
  expect(
    result.events.filter((event) => event.type === "think_finished").map((event) => event.actorId),
  ).toEqual([elda, mara, tom]);
  expect(checkInvariants(result)).toEqual([]);
});
