import { expect, it } from "vitest";
import { createMockBrain } from "@brain/adapters/mock";
import { createMemoryCallLog, withCallLog } from "@brain/call-log";
import { createReplayBrain } from "@brain/adapters/replay";
import { createDialogueState } from "@bridge/dialogue-state";
import { startConversation } from "@sim/conversation/session";
import { hashWorld } from "@sim/hash";
import { cast, mara, world } from "../test-support";
import { replyToPlayer } from "./player";

it("carries the logged reply id to visible/overheard lines and reproduces it on replay", async () => {
  const initial = world();
  const together = {
    ...initial,
    player: { ...initial.player, location: initial.npcs[mara]!.location },
  };
  const started = startConversation(together, "player", [mara], together.player.location);
  const log = createMemoryCallLog();
  const brain = withCallLog(
    createMockBrain(() => ({
      say: "The chapel needs tending.",
      thought: "Keep to my work.",
      endConversation: false,
      offer: null,
    })),
    log,
    { runId: "report-source" },
  );
  const result = await replyToPlayer(started.world, started.conversationId, brain, { cast });
  const state = createDialogueState();
  state.observe(result.world, result.world.events);
  const view = state.snapshot(result.world);
  const generation = { promptVersion: "reply@7", callId: log.entries()[0]?.callId };
  expect(view.dialogue?.turns[0]?.generation).toEqual(generation);
  expect(view.overheard[0]?.generation).toEqual(generation);
  const replay = await replyToPlayer(
    started.world,
    started.conversationId,
    createReplayBrain(log.entries()),
    { cast },
  );
  expect(hashWorld(replay.world)).toBe(hashWorld(result.world));
});
