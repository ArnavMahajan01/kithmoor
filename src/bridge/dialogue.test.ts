import { describe, expect, it } from "vitest";
import { createMockBrain } from "@brain/adapters/mock";
import type { Brain, ThinkRequest } from "@brain/types";
import { moveNpc, tom, cast } from "@minds/test-support";
import { replyToPlayer } from "@minds/conversation/player";
import { eventId, objectId } from "@shared/ids";
import { createLogger } from "@shared/logger";
import { activeConversationOf } from "@sim/conversation/session";
import { applyClaims } from "@sim/knowledge/claims";
import { applyPlayerCommand, playerSay } from "@sim/player/commands";
import { tick } from "@sim/scheduler";
import { checkInvariants } from "@sim/invariants";
import { startingWorld } from "./starting-world";
import { createDialogueState } from "./dialogue-state";
import { FromWorkerSchema, type FromWorker } from "./protocol";
import { createWorkerHost } from "./worker-host";

const rod = objectId("obj:fishing-rod");
const rope = objectId("obj:rope");
const reply = {
  say: "You can borrow my fishing rod.",
  thought: "private",
  endConversation: false,
  offer: "fishing rod",
};
function scene() {
  let world = startingWorld(42, "stolen-relic");
  world = moveNpc(world, tom, world.player.location);
  world = {
    ...world,
    placements: { ...world.placements, [rod]: { heldBy: tom }, [rope]: { heldBy: "player" } },
  };
  return world;
}
function talking() {
  const world = applyPlayerCommand(scene(), { type: "talk", to: tom }).world;
  const id = activeConversationOf(world, "player")?.id;
  if (!id) throw new Error("Missing session");
  return { world, id };
}

describe("deferred dialogue offers", () => {
  it("holds a final offer until accepted, transfers exactly once and releases the NPC", async () => {
    const { world, id } = talking();
    const result = await replyToPlayer(
      world,
      id,
      createMockBrain(() => ({ ...reply, endConversation: true })),
      { cast, deferOffers: true },
    );
    expect(result.world.placements[rod]).toEqual({ heldBy: tom });
    expect(result.world.conversations[id]?.pendingOffer?.endsConversation).toBe(true);
    const waiting = tick(result.world, 35);
    expect(waiting.conversations[id]?.status).toBe("active");
    const accepted = applyPlayerCommand(waiting, {
      type: "resolveOffer",
      conversationId: id,
      accept: true,
    });
    expect(accepted.rejection).toBeNull();
    expect(accepted.world.placements[rod]).toEqual({ heldBy: "player" });
    expect(accepted.world.conversations[id]?.status).toBe("ended");
    expect(accepted.world.npcs[tom]?.inConversation).toBeNull();
    expect(checkInvariants(accepted.world)).toEqual([]);
    expect(
      applyPlayerCommand(accepted.world, { type: "resolveOffer", conversationId: id, accept: true })
        .events,
    ).toHaveLength(0);
  });
  it("declining keeps ownership, and acceptance rechecks changed ownership", async () => {
    const { world, id } = talking();
    const result = await replyToPlayer(
      world,
      id,
      createMockBrain(() => reply),
      { cast, deferOffers: true },
    );
    const changed = {
      ...result.world,
      placements: { ...result.world.placements, [rod]: { at: world.player.location } },
    };
    const failed = applyPlayerCommand(changed, {
      type: "resolveOffer",
      conversationId: id,
      accept: true,
    });
    expect(failed.rejection).not.toBeNull();
    expect(failed.world.placements[rod]).toEqual({ at: world.player.location });
    const declined = applyPlayerCommand(result.world, {
      type: "resolveOffer",
      conversationId: id,
      accept: false,
    });
    expect(declined.world.placements[rod]).toEqual({ heldBy: tom });
    expect(declined.world.conversations[id]?.pendingOffer).toBeUndefined();
  });
});

describe("dialogue worker", () => {
  it("blocks player input before the world or prompts while allowing the next ordinary line", async () => {
    const brain = createMockBrain((call) =>
      call.purpose === "reply" ? { ...reply, offer: null } : undefined,
    );
    const { host, id, posted } = setup(brain);
    await host.idle();
    host.receive({
      type: "command",
      command: { type: "playerSay", conversationId: id, text: "p0rn" },
    });
    host.step();
    await host.idle();
    expect(JSON.stringify(host.world())).not.toContain("p0rn");
    expect(host.world()?.counters.blocked_input_explicit).toBe(1);
    expect(JSON.stringify(brain.calls)).not.toContain("p0rn");
    expect(brain.calls.filter((call) => call.purpose === "reply")).toHaveLength(0);
    expect(posted).toContainEqual({
      type: "error",
      message: "Your character wouldn't say that.",
      stopped: false,
    });
    host.receive({
      type: "command",
      command: { type: "playerSay", conversationId: id, text: "Hello" },
    });
    host.step();
    await host.idle();
    expect(brain.calls.some((call) => call.purpose === "reply")).toBe(true);
  });
  it("applies the checked content preference to the next real reply prompt", async () => {
    for (const allowed of [false, true]) {
      const requests: ThinkRequest<unknown>[] = [];
      const mock = createMockBrain((call) =>
        call.purpose === "quick-replies"
          ? { options: ["Hello", "How are you?", "Any news?"] }
          : { ...reply, offer: null },
      );
      const { host, id } = setup({
        think: (request) => {
          requests.push(request);
          return mock.think(request);
        },
      });
      host.receive({ type: "setMildLanguage", allowed });
      host.receive({
        type: "command",
        command: { type: "playerSay", conversationId: id, text: "Hello" },
      });
      host.step();
      await host.idle();
      const asked = requests.find((request) => request.purpose === "reply");
      expect(asked?.system).toContain(allowed ? "Mild swearing is allowed." : "Avoid swearing.");
      expect(asked?.system).toContain("real-world hate");
    }
  });
  function setup(brain: Brain) {
    const posted: FromWorker[] = [];
    const host = createWorkerHost({
      post: (message) => {
        expect(FromWorkerSchema.safeParse(message).success).toBe(true);
        posted.push(structuredClone(message));
      },
      startingWorld: scene,
      createBrain: () => ({ brain, model: "scripted" }),
      logger: createLogger("test", { sink: () => {} }),
    });
    host.receive({ type: "init", seed: 42, mystery: "stolen-relic" });
    host.receive({ type: "command", command: { type: "talk", to: tom } });
    host.step();
    const id = activeConversationOf(host.world()!, "player")?.id;
    if (!id) throw new Error("Missing session");
    return { host, id, posted };
  }
  it("buffers untrusted progress, ignores duplicate sends and drops a late reply after Goodbye", async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let replies = 0;
    const mock = createMockBrain(() => ({ ...reply, offer: null }));
    const brain: Brain = {
      async think(request) {
        if (request.purpose === "reply") {
          replies++;
          request.onSay?.("You can");
          await gate;
        }
        return mock.think(request);
      },
    };
    const { host, id, posted } = setup(brain);
    const command = { type: "playerSay", conversationId: id, text: "Hello" };
    host.receive({ type: "command", command });
    host.receive({ type: "command", command });
    host.step();
    expect(replies).toBe(1);
    expect(
      posted.some(
        (message) =>
          message.type === "snapshot" && message.snapshot.dialogue?.partial === "You can",
      ),
    ).toBe(false);
    host.receive({ type: "command", command: { type: "endConversation", conversationId: id } });
    host.step();
    release();
    await host.idle();
    expect(
      host.world()?.events.filter((event) => event.type === "said" && event.conversationId === id),
    ).toHaveLength(1);
    expect(host.world()?.conversations[id]?.replyPending).toBeUndefined();
  });
  it("includes a gift in the next reply and generates options without private thoughts", async () => {
    const requests: ThinkRequest<unknown>[] = [];
    const mock = createMockBrain((call) =>
      call.purpose === "quick-replies"
        ? { options: ["Thanks!", "How are you?", "What happened?"] }
        : { ...reply, say: "Thank you for the rope.", offer: null },
    );
    const { host, id, posted } = setup({
      think: (request) => {
        requests.push(request);
        return mock.think(request);
      },
    });
    host.receive({ type: "command", command: { type: "give", objectId: rope, to: tom } });
    host.step();
    host.receive({
      type: "command",
      command: { type: "playerSay", conversationId: id, text: "For you." },
    });
    host.step();
    await host.idle();
    const asked = requests.find((request) => request.purpose === "reply");
    expect(JSON.stringify(asked?.messages)).toContain("Just received from the newcomer");
    expect(JSON.stringify(asked?.messages)).toContain("Rope");
    const quick = requests.find((request) => request.purpose === "quick-replies");
    expect(quick?.priority).toBe("player");
    expect(JSON.stringify(quick?.messages)).not.toContain("private");
    const last = posted.filter((message) => message.type === "snapshot").at(-1);
    expect(last?.snapshot.dialogue?.options).toHaveLength(3);
  });
});

it("keeps only 20 nearby speech lines and links only heard journal rumors", () => {
  const state = createDialogueState();
  const initial = talking();
  const { id } = initial;
  let world = initial.world;
  state.observe(world, world.events);
  for (let i = 0; i < 22; i++) {
    const before = world.events.length;
    // Speak as Tom using the same event/session function, without a model.
    const next = playerSay(world, id, `Question ${i}`);
    if (next.ok) world = next.value.world;
    const event = {
      type: "said" as const,
      id: eventId(`evt:${1000 + i}`),
      time: world.time,
      actorId: tom,
      locationId: world.player.location,
      text: `Heard ${i}`,
      toId: "player" as const,
    };
    state.observe(world, [...world.events.slice(before), event]);
    if (i === 21) {
      world = applyClaims(world, event, [
        { factId: null, statement: "A visitor saw strange lights." },
      ]);
      state.observe(world, world.events.slice(-1));
    }
  }
  expect(state.snapshot(world).overheard).toHaveLength(20);
  expect(state.snapshot(world).overheard[0]?.text).toBe("Heard 2");
  expect(state.snapshot(world).overheard.at(-1)?.rumorId).not.toBeNull();
  expect(state.snapshot(world).journalRumors).toHaveLength(1);
  expect(state.snapshot(world).dialogue?.id).toBe(id);
});

it("keeps ticking during a slow configured input check and does not submit a blocked line", async () => {
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const posted: FromWorker[] = [];
  const brain = createMockBrain((call) =>
    call.purpose === "reply" ? { ...reply, offer: null } : undefined,
  );
  const host = createWorkerHost({
    post: (message) => posted.push(message),
    startingWorld: scene,
    createBrain: () => ({ brain, model: "test" }),
    logger: createLogger("test", { sink: () => {} }),
    moderation: {
      check: async () => {
        await gate;
        return { allowed: false, category: "harm" };
      },
    },
  });
  host.receive({ type: "init", seed: 42, mystery: "stolen-relic" });
  host.receive({ type: "command", command: { type: "talk", to: tom } });
  host.step();
  const id = activeConversationOf(host.world()!, "player")!.id;
  host.receive({
    type: "command",
    command: { type: "playerSay", conversationId: id, text: "A checked draft" },
  });
  for (let i = 0; i < 40; i++) host.step();
  expect(host.world()!.time.minute).toBeGreaterThan(360);
  expect(JSON.stringify(host.world())).not.toContain("A checked draft");
  release();
  await host.idle();
  host.step();
  await host.idle();
  expect(brain.calls.filter((call) => call.purpose === "reply")).toHaveLength(0);
  expect(posted).toContainEqual({
    type: "error",
    stopped: false,
    message: "Your character wouldn't say that.",
  });
});
