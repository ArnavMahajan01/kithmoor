import { describe, expect, it } from "vitest";
import { createMockBrain, mockFailure } from "@brain/adapters/mock";
import { brainError } from "@brain/errors";
import { startConversation } from "@sim/conversation/session";
import { checkInvariants } from "@sim/invariants";
import { knows, learn } from "@sim/knowledge/knowledge";
import { TOM_OWES, withFacts } from "@sim/knowledge/test-support";
import { memoriesOf } from "@sim/memory/store";
import { recordObservations } from "@sim/memory/observe";
import { buildNames } from "@sim/perception-text";
import { tick } from "@sim/scheduler";
import type { WorldState } from "@sim/world";
import { castList } from "../cast";
import { CLAIMS_PURPOSE } from "../claims/extract";
import { captureLogger, cast, CHAPEL, elda, mara, moveNpc, tom, world } from "../test-support";
import { nextSpeaker, runConversationStep, TURN_PURPOSE } from "./turns";

const line = (say: string, endConversation = false) => ({ say, endConversation, thought: "Hm." });

function talking(base: WorldState = world()) {
  const w = moveNpc(moveNpc(base, mara, CHAPEL), tom, CHAPEL);
  return startConversation(w, mara, [tom], CHAPEL);
}

/** Runs rounds a minute apart until no conversation is active or `rounds` is reached. */
async function run(
  w: WorldState,
  brain: Parameters<typeof runConversationStep>[1],
  rounds: number,
) {
  let current = w;
  for (let i = 0; i < rounds; i++) {
    current = await runConversationStep(current, brain, { cast, logger: captureLogger() });
    if (Object.values(current.conversations).every((c) => c?.status !== "active")) break;
    current = tick(current, 1);
  }
  return current;
}

const saidIn = (w: WorldState) =>
  w.events.filter((event) => event.type === "said" && event.conversationId !== undefined);

describe("turn taking (spec 158)", () => {
  it("a 4-turn mock conversation produces 4 said events, alternating speakers", async () => {
    const { world: w, conversationId } = talking();
    const brain = createMockBrain({
      [TURN_PURPOSE]: [
        line("Morning, Mara."),
        line("Morning, Tom."),
        line("Fish biting?"),
        line("Some. Good day.", true),
      ],
    });
    const after = await run(w, brain, 10);
    const said = saidIn(after);
    expect(said).toHaveLength(4);
    expect(said.map((event) => event.actorId)).toEqual([tom, mara, tom, mara]);
    expect(
      said.every((event) => event.type === "said" && event.conversationId === conversationId),
    ).toBe(true);
    expect(after.conversations[conversationId]).toMatchObject({
      status: "ended",
      endReason: "finished",
      lineCount: 4,
    });
    expect(checkInvariants(after)).toEqual([]);
  });

  it("uses a minute per line with nearby conversation priority", async () => {
    const { world: w } = talking();
    const brain = createMockBrain(() => line("Mm."));
    const once = await runConversationStep(w, brain, { cast });
    const sameMinute = await runConversationStep(once, brain, { cast });
    expect(brain.calls).toHaveLength(1);
    expect(sameMinute).toBe(once);
  });

  it("the next speaker follows the order they joined", () => {
    const { world: w, conversationId } = talking();
    const conversation = w.conversations[conversationId];
    if (!conversation) throw new Error("no conversation");
    expect(nextSpeaker(conversation)).toBe(tom);
  });
});

describe("ending (spec 159)", () => {
  it("the hard cap ends a conversation with a mock that never ends it", async () => {
    const { world: w, conversationId } = talking();
    const brain = createMockBrain(() => line("And another thing."));
    const after = await run(w, brain, 20);
    expect(after.conversations[conversationId]).toMatchObject({
      status: "ended",
      endReason: "max_turns",
      lineCount: 8,
    });
    expect(brain.calls).toHaveLength(8);
    expect(after.npcs[mara]?.inConversation).toBeNull();
    expect(after.npcs[tom]?.inConversation).toBeNull();
  });

  it("a failed model call ends it with no_reply, and nobody is left stuck", async () => {
    const { world: w, conversationId } = talking();
    const brain = createMockBrain({ [TURN_PURPOSE]: [mockFailure(brainError("timeout", "slow"))] });
    const after = await runConversationStep(w, brain, { cast, logger: captureLogger() });
    expect(after.conversations[conversationId]?.endReason).toBe("no_reply");
    expect(after.npcs[tom]?.inConversation).toBeNull();
  });

  it("each participant remembers it once (spec 160)", async () => {
    const { world: w, conversationId } = talking();
    const brain = createMockBrain({ [TURN_PURPOSE]: [line("Morning."), line("Bye then.", true)] });
    const after = recordObservations(await run(w, brain, 5), buildNames(w, castList(cast)));
    for (const id of [mara, tom]) {
      expect(memoriesOf(after, id).filter((m) => m.conversationId === conversationId)).toHaveLength(
        1,
      );
    }
  });
});

describe("overhearing (spec 162)", () => {
  it("an overhearer learns a valid fact through fact transfer", async () => {
    const base = moveNpc(learn(withFacts(world()), tom, TOM_OWES.id, "seed"), elda, CHAPEL);
    const { world: w } = talking(base);
    const brain = createMockBrain({
      [TURN_PURPOSE]: [line("I owe the miller money, Mara.", true)],
      [CLAIMS_PURPOSE]: [
        {
          claims: [
            { factId: TOM_OWES.id, statement: "Tom owes the miller money.", confidence: 0.9 },
          ],
        },
      ],
    });
    const after = await runConversationStep(w, brain, { cast });
    expect(knows(after, elda, TOM_OWES.id)).toBe(true);
    expect(knows(after, mara, TOM_OWES.id)).toBe(true);
    const memory = recordObservations(after, buildNames(after, castList(cast)));
    expect(
      memoriesOf(memory, elda).some((m) => m.text.startsWith("Overheard Tom telling Mara")),
    ).toBe(true);
    expect(memoriesOf(memory, mara).find((m) => m.kind === "conversation")?.text).toBe(
      'You talked with Tom at The Chapel (1 line). Tom claimed: "Tom owes the miller money."',
    );
  });
});

it("uses a configured villager conversation cap", async () => {
  const { world: initial, conversationId } = talking();
  const brain = createMockBrain((call) =>
    call.purpose === TURN_PURPOSE ? line("Good morning.") : undefined,
  );
  let current = initial;
  for (let i = 0; i < 8; i++) {
    current = await runConversationStep(tick(current, 1), brain, {
      cast,
      maxTurns: 4,
      logger: captureLogger(),
    });
    if (current.conversations[conversationId]?.status === "ended") break;
  }
  expect(current.conversations[conversationId]?.status).toBe("ended");
  expect(current.conversations[conversationId]?.lineCount).toBe(4);
});

it("keeps an NPC conversation open when its distant turn is deferred", async () => {
  const { world: w, conversationId } = talking();
  const deferred = createMockBrain({
    [TURN_PURPOSE]: [mockFailure(brainError("deferred", "Try next hour"))],
  });
  const after = await runConversationStep(w, deferred, { cast, logger: captureLogger() });
  expect(after.conversations[conversationId]?.status).toBe("active");
  expect(saidIn(after)).toEqual(saidIn(w));
});
