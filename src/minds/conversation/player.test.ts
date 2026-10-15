import { describe, expect, it } from "vitest";
import { createMockBrain, mockFailure } from "@brain/adapters/mock";
import { brainError } from "@brain/errors";
import { objectId } from "@shared/ids";
import { PLAYER } from "@sim/actors";
import { holding } from "@sim/actions/test-support";
import { activeConversationOf } from "@sim/conversation/session";
import { checkInvariants } from "@sim/invariants";
import { inventoryOf } from "@sim/inventory";
import { memoriesOf, setModelImportance } from "@sim/memory/store";
import { recordObservations } from "@sim/memory/observe";
import { buildNames } from "@sim/perception-text";
import { applyPlayerCommand, playerSay } from "@sim/player/commands";
import { tick } from "@sim/scheduler";
import type { WorldState } from "@sim/world";
import { castList } from "../cast";
import { decide } from "../decide/decide";
import {
  captureLogger,
  cast,
  CHAPEL,
  moveNpc,
  QUIET,
  recording,
  tom,
  world,
} from "../test-support";
import { replyToPlayer } from "./player";
import { REPLY_PURPOSE } from "./turns";

const ROD = objectId("obj:fishing-rod");
const reply = (say: string, extra: Record<string, unknown> = {}) => ({
  say,
  endConversation: false,
  thought: "A stranger.",
  ...extra,
});

/** The player and Tom (holding his rod) at the chapel, talking, and the player has said `line`. */
function talking(line = "Do you fish?"): {
  world: WorldState;
  id: NonNullable<ReturnType<typeof activeConversationOf>>["id"];
} {
  let w = holding(moveNpc(world(), tom, CHAPEL), tom, ROD);
  w = { ...w, player: { ...w.player, location: CHAPEL } };
  w = applyPlayerCommand(w, { type: "talk", to: tom }).world;
  const id = activeConversationOf(w, PLAYER)?.id;
  if (!id) throw new Error("no conversation");
  const said = playerSay(w, id, line);
  if (!said.ok) throw new Error(said.error.message);
  return { world: said.value.world, id };
}

describe("the villager's reply (spec 168)", () => {
  it("is asked at player priority and said into the conversation", async () => {
    const { world: w, id } = talking();
    const brain = recording(createMockBrain({ [REPLY_PURPOSE]: [reply("Every morning.")] }));
    const { world: after } = await replyToPlayer(w, id, brain, { cast });
    expect(brain.requests.map((request) => [request.purpose, request.priority])).toEqual([
      [REPLY_PURPOSE, "player"],
    ]);
    expect(after.conversations[id]?.turns.map((turn) => [turn.speaker, turn.text])).toEqual([
      [PLAYER, "Do you fish?"],
      [tom, "Every morning."],
    ]);
    expect(
      after.events.find((event) => event.type === "said" && event.actorId === tom),
    ).toMatchObject({
      toId: PLAYER,
      conversationId: id,
    });
  });

  it("a reply with an offer hands the player the thing the villager holds", async () => {
    const { world: w, id } = talking("Could I borrow your rod?");
    const brain = createMockBrain({
      [REPLY_PURPOSE]: [reply("Here, take it.", { offer: "fishing pole" })],
    });
    const { world: after, offer } = await replyToPlayer(w, id, brain, { cast });
    expect(offer).toEqual({ kind: "given", objectId: ROD });
    expect(inventoryOf(after, PLAYER)).toEqual([ROD]);
    expect(activeConversationOf(after, PLAYER)?.id).toBe(id);
    expect(checkInvariants(after)).toEqual([]);
  });

  it("an offer of something the villager doesn't hold gives nothing", async () => {
    const { world: w, id } = talking();
    const logger = captureLogger();
    const brain = createMockBrain({
      [REPLY_PURPOSE]: [reply("Take the relic!", { offer: "relic" })],
    });
    const { world: after, offer } = await replyToPlayer(w, id, brain, { cast, logger });
    expect(offer).toEqual({ kind: "not_held", name: "relic" });
    expect(inventoryOf(after, PLAYER)).toEqual([]);
    expect(logger.warnings).toHaveLength(1);
  });

  it("ending it, or a failed call, ends the conversation", async () => {
    const { world: w, id } = talking();
    const ending = createMockBrain({
      [REPLY_PURPOSE]: [reply("Good day.", { endConversation: true })],
    });
    expect((await replyToPlayer(w, id, ending, { cast })).world.conversations[id]?.endReason).toBe(
      "finished",
    );
    const failing = createMockBrain({
      [REPLY_PURPOSE]: [mockFailure(brainError("timeout", "slow"))],
    });
    const failed = await replyToPlayer(w, id, failing, { cast, logger: captureLogger() });
    expect(failed.world.conversations[id]?.endReason).toBe("no_reply");
    expect(failed.world.npcs[tom]?.inConversation).toBeNull();
  });
});

describe("villagers remember the player (spec 169)", () => {
  async function remembered(): Promise<WorldState> {
    const { world: w, id } = talking("Do you fish? I'm new here.");
    const brain = createMockBrain({
      [REPLY_PURPOSE]: [
        reply("Every morning."),
        reply("Welcome, then.", { endConversation: true }),
      ],
    });
    let current = (await replyToPlayer(w, id, brain, { cast })).world;
    current = tick(current, 1);
    const said = playerSay(current, id, "Who looks after the chapel keys?");
    if (!said.ok) throw new Error(said.error.message);
    current = (await replyToPlayer(said.value.world, id, brain, { cast })).world;
    return recordObservations(current, buildNames(current, castList(cast)));
  }

  it("the memory is at least importance 6 and quotes up to two of the player's lines", async () => {
    const memory = memoriesOf(await remembered(), tom).find((m) => m.kind === "conversation");
    expect(memory?.importance).toBeGreaterThanOrEqual(6);
    expect(memory?.text).toBe(
      'You talked with the newcomer at The Chapel (4 lines). The newcomer said: "Do you fish? I\'m new here." and "Who looks after the chapel keys?"',
    );
  });

  it("the model's score never takes it below 6", async () => {
    const w = await remembered();
    const memory = memoriesOf(w, tom).find((m) => m.kind === "conversation");
    if (!memory) throw new Error("no memory");
    const scored = setModelImportance(w, tom, memory.id, 2);
    expect(memoriesOf(scored, tom).find((m) => m.id === memory.id)?.importance).toBe(6);
  });

  it("the next day's decision prompt includes the memory", async () => {
    const nextDay = tick(await remembered(), 24 * 60);
    const brain = recording(createMockBrain({ decision: [QUIET] }));
    await decide(nextDay, tom, brain, { cast });
    const prompt = brain.requests[0]?.messages.map((m) => m.content).join("\n") ?? "";
    expect(prompt).toContain(
      "Yesterday at dawn: You talked with the newcomer at The Chapel (4 lines).",
    );
  });
});
