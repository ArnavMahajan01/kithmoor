import { describe, expect, it } from "vitest";
import { createMockBrain, mockFailure } from "@brain/adapters/mock";
import { brainError } from "@brain/errors";
import { execSay } from "@sim/actions/say";
import { good } from "@sim/actions/test-support";
import { describeEvent } from "@sim/event-text";
import { checkInvariants } from "@sim/invariants";
import { knownFact, knows, learn } from "@sim/knowledge/knowledge";
import {
  CHAPEL,
  HAD_RELIC,
  LANTERN_AT_WELL,
  TOM_OWES,
  withFacts,
} from "@sim/knowledge/test-support";
import { buildNames } from "@sim/perception-text";
import type { WorldState } from "@sim/world";
import { castList } from "../cast";
import { captureLogger, cast, elda, mara, moveNpc, tom, world } from "../test-support";
import { CLAIMS_PURPOSE, runClaimChecks } from "./extract";

/** Tom (who knows he owes money) and Elda at the chapel; Mara at home. */
function scene(): WorldState {
  const w = learn(withFacts(world()), tom, TOM_OWES.id, "seed");
  return moveNpc(moveNpc(w, tom, CHAPEL), elda, CHAPEL);
}

const say = (w: WorldState, text: string, who = tom) => good(execSay(w, who, text)).world;

describe("runClaimChecks", () => {
  it("small talk never triggers a claim call", async () => {
    const brain = createMockBrain({});
    let w = say(scene(), "Good morning, lovely weather.");
    w = say(w, "Fancy an ale later?");
    const checked = await runClaimChecks(w, brain, { cast });
    expect(brain.calls).toHaveLength(0);
    expect(checked.claimsCheckedUpTo).toBe(w.counters.evt);
    expect(checked.claimCounts.valid + checked.claimCounts.unverified).toBe(0);
  });

  it("asks at background priority, then Elda learns the fact from Tom", async () => {
    const brain = createMockBrain({
      [CLAIMS_PURPOSE]: [
        { claims: [{ factId: TOM_OWES.id, statement: "Tom owes the miller.", confidence: 0.9 }] },
      ],
    });
    const w = say(scene(), "Elda, I owe the miller and I can't pay. Don't tell Mara.");
    const checked = await runClaimChecks(w, brain, { cast });
    expect(brain.calls.map((call) => call.purpose)).toEqual([CLAIMS_PURPOSE]);
    expect(knownFact(checked, elda, TOM_OWES.id)).toEqual({
      learnedAt: checked.time,
      source: tom,
      believed: true,
    });
    expect(knows(checked, mara, TOM_OWES.id)).toBe(false);
    expect(checked.claimCounts.valid).toBe(1);
    expect(checkInvariants(checked)).toEqual([]);
  });

  it("a hallucinated claim becomes a rumor and shows in the transcript", async () => {
    const brain = createMockBrain({
      [CLAIMS_PURPOSE]: [
        {
          claims: [
            {
              factId: LANTERN_AT_WELL.id,
              statement: "A lantern was at the well.",
              confidence: 0.7,
            },
          ],
        },
      ],
    });
    const w = say(scene(), "I bet someone carried a lantern to the well at midnight.");
    const checked = await runClaimChecks(w, brain, { cast });
    expect(knows(checked, elda, LANTERN_AT_WELL.id)).toBe(false);
    expect(checked.rumors.map((rumor) => rumor.category)).toEqual(["hallucinated"]);
    const names = buildNames(checked, castList(cast));
    expect(checked.events.slice(-2).map((event) => describeEvent(event, names, null))).toEqual([
      'Tom said: "I bet someone carried a lantern to the well at midnight."',
      '  ≈ rumor: "A lantern was at the well."',
    ]);
  });

  it("an id that was not offered is invalid output, retried once, then logged and skipped", async () => {
    const madeUp = { claims: [{ factId: "fact:made-up", statement: "Nonsense.", confidence: 1 }] };
    const brain = createMockBrain({ [CLAIMS_PURPOSE]: [madeUp, madeUp] });
    const logger = captureLogger();
    const w = say(scene(), "Mara and the relic, I tell you.");
    const checked = await runClaimChecks(w, brain, { cast, logger });
    expect(brain.calls).toHaveLength(2);
    expect(logger.warnings).toHaveLength(1);
    expect(checked.claimsCheckedUpTo).toBe(w.counters.evt);
    expect(checked.events).toEqual(w.events);
  });

  it("a failed call is logged and the line is not checked again", async () => {
    const brain = createMockBrain({
      [CLAIMS_PURPOSE]: [mockFailure(brainError("timeout", "too slow"))],
    });
    const logger = captureLogger();
    const w = say(scene(), "Mara took the relic.");
    const once = await runClaimChecks(w, brain, { cast, logger });
    const twice = await runClaimChecks(once, brain, { cast, logger });
    expect(brain.calls).toHaveLength(1);
    expect(logger.warnings[0]).toMatch(/timeout/);
    expect(twice).toEqual(once);
  });

  it("checks lines in the order they were said and only once", async () => {
    const brain = createMockBrain({
      [CLAIMS_PURPOSE]: [
        { claims: [{ factId: TOM_OWES.id, statement: "Tom owes money.", confidence: 0.9 }] },
        { claims: [{ factId: null, statement: "The relic glows at night.", confidence: 0.4 }] },
      ],
    });
    let w = say(scene(), "Tom here owes money, you know.");
    w = say(w, "And the relic glows at night.");
    const checked = await runClaimChecks(w, brain, { cast });
    const again = await runClaimChecks(checked, brain, { cast });
    expect(brain.calls).toHaveLength(2);
    expect(again).toEqual(checked);
    expect(checked.claimCounts).toMatchObject({ valid: 1, unverified: 1 });
    expect(knows(checked, elda, HAD_RELIC.id)).toBe(false);
  });
});

describe("runClaimChecks, after the phase 0 gate", () => {
  it("a line that is only questions never costs a call", async () => {
    const brain = createMockBrain({});
    const w = say(scene(), "Did Mara take the relic? Where is it now?");
    const checked = await runClaimChecks(w, brain, { cast });
    expect(brain.calls).toHaveLength(0);
    expect(checked.claimsCheckedUpTo).toBe(w.counters.evt);
  });

  it("drops a match the line's words don't carry, so nobody learns it", async () => {
    const brain = createMockBrain({
      [CLAIMS_PURPOSE]: [
        { claims: [{ factId: TOM_OWES.id, statement: "Tom owes the miller.", confidence: 0.9 }] },
      ],
    });
    const w = say(scene(), "I walked past the mill this morning, Elda. Tom here was there too.");
    const checked = await runClaimChecks(w, brain, { cast });
    expect(brain.calls).toHaveLength(1);
    expect(knows(checked, elda, TOM_OWES.id)).toBe(false);
    expect(checked.claimCounts.valid).toBe(0);
    expect(checked.rumors).toEqual([]);
  });
});

it("retries a budget-deferred claim rather than advancing past the speech", async () => {
  const { createCallBudget } = await import("@brain/call-budget");
  const { createQueuedBrain } = await import("@brain/queue");
  let minute = 360;
  const budget = createCallBudget(() => minute, { maxCallsPerGameHour: 1 });
  budget.started("far");
  const inner = createMockBrain({
    [CLAIMS_PURPOSE]: [
      { claims: [{ factId: TOM_OWES.id, statement: "Tom owes the miller.", confidence: 0.9 }] },
    ],
  });
  const brain = createQueuedBrain(inner, { admission: budget });
  const w = say(scene(), "Elda, I owe the miller and I can't pay.");
  const held = await runClaimChecks(w, brain, { cast });
  expect(inner.calls).toHaveLength(0);
  minute += 60;
  const checked = await runClaimChecks(held, brain, { cast });
  expect(inner.calls).toHaveLength(1);
  expect(knows(checked, elda, TOM_OWES.id)).toBe(true);
});

it("still checks daytime speech while heavy memory work waits for night", async () => {
  const { runBackgroundWork } = await import("../reflection/reflect");
  const initial = scene();
  const w = say(
    { ...initial, time: { day: 1, minute: 720 } },
    "Elda, I owe the miller and I can't pay.",
  );
  const brain = createMockBrain({
    [CLAIMS_PURPOSE]: [
      { claims: [{ factId: TOM_OWES.id, statement: "Tom owes the miller.", confidence: 0.9 }] },
    ],
  });
  const checked = await runBackgroundWork(w, brain, { cast });
  expect(knows(checked, elda, TOM_OWES.id)).toBe(true);
  expect(brain.calls.map((call) => call.purpose)).toEqual([CLAIMS_PURPOSE]);
});
