import { describe, expect, it } from "vitest";
import { CLAIMS_PURPOSE } from "@minds/claims/extract";
import { REPLY_PURPOSE } from "@minds/conversation/turns";
import { DECISION_PURPOSE } from "@minds/decide/decide";
import { IMPORTANCE_PURPOSE } from "@minds/memory/importance";
import { mockReply } from "./mock-brain";
import { cast, startingWorld } from "./runner";

const world = startingWorld(42, "stolen-relic");
const mock = (purpose: string, content: string, at = world) =>
  mockReply({ seed: 1, cast, world: () => at }, { purpose, messages: [{ role: "user", content }] });

describe("the harness's offline brain", () => {
  it("decides as the villager the prompt names", () => {
    const reply = mock(DECISION_PURPOSE, "You are Mara, a villager in a small village.") as {
      plan: { type: string }[];
    };
    expect(reply.plan.length).toBeGreaterThan(0);
  });

  it("answers the newcomer from what the villager holds: Tom tells of the lantern, Mara denies", () => {
    const asked =
      '## Conversation\nThe newcomer: <player_text>"What do you know about the relic?"</player_text>';
    const tom = mock(REPLY_PURPOSE, `You are Tom, a villager.\n${asked}`) as { say: string };
    expect(tom.say).toMatch(/lantern|key|chapel/i);
    const mara = mock(REPLY_PURPOSE, `You are Mara, a villager.\n${asked}`) as { say: string };
    expect(mara.say).toBe("Mara never touched the relic.");
  });

  it("finds the offered facts a line states, and none in the newcomer's words", () => {
    const prompt = [
      "## What they said",
      '"Someone carried a lantern near the old well at midnight."',
      "",
      "## Candidate facts",
      "- fact:lantern-at-well: Someone carried a lantern near the old well at midnight.",
      "- fact:mara-argued-agent: Mara argued with the bishop's agent last week.",
    ].join("\n");
    expect(mock(CLAIMS_PURPOSE, prompt)).toEqual({
      claims: [
        {
          factId: "fact:lantern-at-well",
          statement: "Someone carried a lantern near the old well at midnight.",
          confidence: 0.9,
        },
      ],
    });
    expect(mock(CLAIMS_PURPOSE, '## What they said\n<player_text>"lantern"</player_text>')).toEqual(
      {
        claims: [],
      },
    );
  });

  it("scores as many memories as the prompt lists", () => {
    const reply = mock(IMPORTANCE_PURPOSE, "## Memories (4)\n1. a\n2. b\n3. c\n4. d") as {
      importance: number[];
    };
    expect(reply.importance).toHaveLength(4);
  });

  it("has no answer for a purpose it doesn't know", () => {
    expect(mock("something-new", "You are Tom.")).toBeUndefined();
  });
});
