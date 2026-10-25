import { expect, it } from "vitest";
import { MARA } from "@content/npcs/ids";
import { starterWorld } from "../test-world";
import { startConversation, speakInConversation } from "./session";
import { checkInvariants } from "../invariants";
import { WorldSchema } from "@persistence/world-schema";
it("keeps code-owned provenance on exactly the spoken event and turn, with a save-compatible schema", () => {
  const initial = starterWorld();
  const world = {
    ...initial,
    player: { ...initial.player, location: initial.npcs[MARA]!.location },
  };
  const started = startConversation(world, "player", [MARA], world.player.location);
  const generation = { promptVersion: "reply@4", callId: "call:7" };
  const spoken = speakInConversation(
    started.world,
    started.conversationId,
    MARA,
    "Good morning.",
    generation,
  );
  expect(spoken.ok).toBe(true);
  if (!spoken.ok) return;
  expect(spoken.value.said.generation).toEqual(generation);
  expect(spoken.value.world.conversations[started.conversationId]?.turns[0]?.generation).toEqual(
    generation,
  );
  expect(checkInvariants(spoken.value.world)).toEqual([]);
  expect(WorldSchema.safeParse(spoken.value.world).success).toBe(true);
});
