import { askReply } from "@minds/conversation/turns";
import type { FilterVerdict } from "./types";
import { expect, it } from "vitest";
import { createMockBrain } from "@brain/adapters/mock";
import type { Brain } from "@brain/types";
import { runMindStep } from "@minds/mind-loop";
import { replyToPlayer } from "@minds/conversation/player";
import { cast, world, moveNpc, tom } from "@minds/test-support";
import { profileOf } from "@minds/cast";
import { createLogger } from "@shared/logger";
import { applyPlayerCommand } from "@sim/player/commands";
import { activeConversationOf } from "@sim/conversation/session";
import { inspectNpcOutput, npcFallback } from "./npc-output";
const quiet = createLogger("test", { sink: () => {} });
it("checks nested proposed speech and logs only a categorized hit", () => {
  const hits: unknown[] = [];
  expect(
    inspectNpcOutput({ plan: [{ type: "say", text: "p0rn" }] }, profileOf(cast, tom), {
      logger: quiet,
      onFilterHit: (hit) => hits.push(hit),
    }),
  ).toMatchObject({ allowed: false });
  expect(hits).toEqual([{ direction: "output", kind: "speech", npcId: tom, category: "explicit" }]);
  expect(npcFallback({ fallbackLine: "p0rn" })).toBe("Hmm. Never mind.");
});
it("keeps blocked thoughts, planned speech and raw debug text out of the world and inspector", async () => {
  const debug: string[] = [];
  const brain = createMockBrain(() => ({
    thought: "p0rn",
    intent: "Speak",
    say: null,
    plan: [{ type: "say", text: "p0rn" }],
  }));
  const result = await runMindStep(world(), brain, {
    cast,
    logger: quiet,
    onDebug: (_id, value) => debug.push(value.raw),
    memory: { logger: quiet },
  });
  expect(JSON.stringify(result.events)).not.toContain("p0rn");
  expect(JSON.stringify(result.npcs)).not.toContain("p0rn");
  expect(debug.length).toBeGreaterThan(0);
  expect(debug.every((raw) => raw === "[Output withheld by text filter.]")).toBe(true);
});
it("buffers untrusted reply chunks and never publishes a blocked reply or offer", async () => {
  const start = world();
  const talking = applyPlayerCommand(moveNpc(start, tom, start.player.location), {
    type: "talk",
    to: tom,
  }).world;
  const session = activeConversationOf(talking, "player")!;
  const chunks: string[] = [];
  const mock = createMockBrain(() => ({
    say: "p0rn",
    thought: "p0rn",
    endConversation: false,
    offer: "fishing rod",
  }));
  const brain: Brain = {
    think: (request) => {
      request.onSay?.("p0rn");
      return mock.think(request);
    },
  };
  const result = await replyToPlayer(talking, session.id, brain, {
    cast,
    logger: quiet,
    deferOffers: true,
    onSay: (text) => chunks.push(text),
  });
  expect(JSON.stringify(result.world.events)).not.toContain("p0rn");
  expect(result.world.conversations[session.id]?.pendingOffer).toBeUndefined();
  expect(chunks).toEqual([npcFallback(profileOf(cast, tom))]);
});

it("runs optional moderation only on the player reply before publishing it", async () => {
  const start = world();
  const talking = applyPlayerCommand(moveNpc(start, tom, start.player.location), {
    type: "talk",
    to: tom,
  }).world;
  const session = activeConversationOf(talking, "player")!;
  const calls: string[] = [];
  const brain = createMockBrain(() => ({
    say: "A seemingly ordinary line.",
    thought: "Quiet",
    endConversation: false,
    offer: null,
  }));
  const result = await replyToPlayer(talking, session.id, brain, {
    cast,
    logger: quiet,
    moderation: {
      check: (text) => {
        calls.push(text);
        return Promise.resolve({ allowed: false, category: "harm" });
      },
    },
  });
  expect(calls).toEqual(["A seemingly ordinary line."]);
  expect(JSON.stringify(result.world.events)).not.toContain("A seemingly ordinary line.");
});

it("does not publish or count a moderation result after the player cancels the reply", async () => {
  const initial = world();
  const talking = applyPlayerCommand(moveNpc(initial, tom, initial.player.location), {
    type: "talk",
    to: tom,
  }).world;
  const session = activeConversationOf(talking, "player")!;
  const controller = new AbortController(),
    hits: unknown[] = [],
    chunks: string[] = [];
  let release: ((verdict: FilterVerdict) => void) | undefined;
  let started: (() => void) | undefined;
  const ready = new Promise<void>((resolve) => {
    started = resolve;
  });
  const pending = askReply(
    talking,
    session,
    tom,
    createMockBrain(() => ({
      say: "Good morning.",
      thought: "Hello.",
      endConversation: false,
      offer: null,
    })),
    {
      cast,
      signal: controller.signal,
      onFilterHit: (hit) => hits.push(hit),
      onSay: (text) => chunks.push(text),
      moderation: {
        check: () =>
          new Promise<FilterVerdict>((resolve) => {
            release = resolve;
            started?.();
          }),
      },
    },
  );
  await ready;
  controller.abort();
  release?.({ allowed: false, category: "harm" });
  const result = await pending;
  expect(result).toMatchObject({ ok: false, error: { kind: "aborted" } });
  expect(hits).toEqual([]);
  expect(chunks).toEqual([]);
});
