import { expect, it } from "vitest";
import type { Placement } from "../placement";
import { npcId, objectId, type ObjectId } from "@shared/ids";
import { starterWorld } from "../test-world";
import { startConversation } from "../conversation/session";
import { resolvePlayerOffer } from "./offers";

it("refuses a full inventory without consuming the offer or moving the item", () => {
  const npc = npcId("npc:tom"),
    rod = objectId("obj:fishing-rod");
  const initial = starterWorld();
  const tom = initial.npcs[npc];
  if (!tom) throw new Error("Missing Tom");
  const started = startConversation(
    { ...initial, player: { ...initial.player, location: tom.location } },
    "player",
    [npc],
    tom.location,
  );
  const session = started.world.conversations[started.conversationId];
  if (!session) throw new Error("Missing session");
  const placements: Record<ObjectId, Placement> = {
    ...started.world.placements,
    [rod]: { heldBy: npc },
  };
  const others = Object.values(started.world.objects)
    .filter((object) => object && object.id !== rod)
    .slice(0, 6);
  for (const object of others) if (object) placements[object.id] = { heldBy: "player" };
  const world = {
    ...started.world,
    placements,
    conversations: {
      ...started.world.conversations,
      [session.id]: {
        ...session,
        pendingOffer: { npcId: npc, objectId: rod, endsConversation: true },
      },
    },
  };
  const result = resolvePlayerOffer(world, session.id, true);
  expect(result.rejection?.code).toBe("recipient_hands_full");
  expect(result.world).toBe(world);
  expect(result.world.placements[rod]).toEqual({ heldBy: npc });
  expect(resolvePlayerOffer(world, session.id, false).world.conversations[session.id]?.status).toBe(
    "ended",
  );
});
