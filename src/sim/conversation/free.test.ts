import { expect, it } from "vitest";
import { npcId } from "@shared/ids";
import { starterWorld } from "../test-world";
import { execWait } from "../actions/wait";
import { checkInvariants } from "../invariants";
import { isFreeForPlayerTalk, isFreeToTalk } from "./free";
import { startPlayerConversation } from "../player/commands";

it("lets the player interrupt stationary work/sleep while protecting travel, thinking and conversations", () => {
  const id = npcId("npc:elda");
  const base = starterWorld(1),
    npc = base.npcs[id]!;
  const together = { ...base, player: { ...base.player, location: npc.location } };
  const wait = execWait(together, id, 60, "sleeping");
  if (!wait.ok) throw Error(wait.error.message);
  expect(isFreeToTalk(wait.value.world, id)).toBe(false);
  expect(isFreeForPlayerTalk(wait.value.world, id)).toBe(true);
  const started = startPlayerConversation(wait.value.world, id);
  if (!started.ok) throw Error(started.error.message);
  expect(started.value.world.npcs[id]).toMatchObject({
    busyUntil: null,
    activity: "idle",
    plan: [],
  });
  expect(started.value.events.map((e) => e.type)).toEqual(["conversation_started"]);
  expect(checkInvariants(started.value.world)).toEqual([]);
  expect(isFreeForPlayerTalk(started.value.world, id)).toBe(false);
  expect(
    isFreeForPlayerTalk(
      { ...together, npcs: { ...together.npcs, [id]: { ...npc, thinking: true } } },
      id,
    ),
  ).toBe(false);
  expect(
    isFreeForPlayerTalk(
      {
        ...together,
        npcs: {
          ...together.npcs,
          [id]: {
            ...npc,
            pending: { type: "move_to", from: npc.location, to: together.player.location },
            busyUntil: { day: 1, minute: 500 },
          },
        },
      },
      id,
    ),
  ).toBe(false);
});
