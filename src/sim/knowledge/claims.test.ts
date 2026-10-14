import { describe, expect, it } from "vitest";
import { STARTER_NPCS } from "@content/npcs";
import { factId } from "@shared/ids";
import { placeActor } from "../actions/test-support";
import { describeEvent } from "../event-text";
import { checkInvariants } from "../invariants";
import { buildNames } from "../perception-text";
import { starterWorld } from "../test-world";
import type { WorldState } from "../world";
import { applyClaims, judgeClaim } from "./claims";
import { knows, learn } from "./knowledge";
import {
  CHAPEL,
  ELDA,
  HAD_RELIC,
  LANTERN_AT_WELL,
  MARA,
  NEVER_TOUCHED,
  speak,
  TOM,
  TOM_OWES,
  withFacts,
} from "./test-support";

const names = buildNames(starterWorld(), STARTER_NPCS);

/** Everyone at the chapel, with the sample facts. */
function together(): WorldState {
  let world = withFacts(starterWorld());
  for (const id of [MARA, TOM, ELDA]) world = placeActor(world, id, CHAPEL);
  return world;
}

describe("judgeClaim (spec 148)", () => {
  it("valid: the speaker knows the fact", () => {
    const world = learn(together(), TOM, TOM_OWES.id, "seed");
    expect(judgeClaim(world, TOM, TOM_OWES.id)).toBe("valid");
  });

  it("hallucinated: a true fact the speaker does not know", () => {
    expect(judgeClaim(together(), TOM, LANTERN_AT_WELL.id)).toBe("hallucinated");
  });

  it("lie: a false fact while the speaker believes the truth it contradicts", () => {
    const world = learn(together(), MARA, HAD_RELIC.id, "witnessed");
    expect(judgeClaim(world, MARA, NEVER_TOUCHED.id)).toBe("lie");
  });

  it("a lie is a lie even when the speaker has also heard the false version", () => {
    let world = learn(together(), MARA, HAD_RELIC.id, "witnessed");
    world = learn(world, MARA, NEVER_TOUCHED.id, TOM);
    expect(judgeClaim(world, MARA, NEVER_TOUCHED.id)).toBe("lie");
  });

  it("not a lie when the speaker holds the truth without believing it", () => {
    const world = learn(together(), MARA, HAD_RELIC.id, TOM, false);
    expect(judgeClaim(world, MARA, NEVER_TOUCHED.id)).toBe("mistaken");
  });

  it("mistaken: a false fact the speaker knows no better about", () => {
    expect(judgeClaim(together(), TOM, NEVER_TOUCHED.id)).toBe("mistaken");
  });

  it("valid: passing on a false fact the speaker was told", () => {
    const world = learn(together(), TOM, NEVER_TOUCHED.id, ELDA);
    expect(judgeClaim(world, TOM, NEVER_TOUCHED.id)).toBe("valid");
  });

  it("unverified: no fact, or one the world does not have", () => {
    expect(judgeClaim(together(), TOM, null)).toBe("unverified");
    expect(judgeClaim(together(), TOM, factId("fact:made-up"))).toBe("unverified");
  });
});

describe("applyClaims", () => {
  it("emits a claim_checked event after the speech and counts each category", () => {
    let world = learn(together(), TOM, TOM_OWES.id, "seed");
    const spoken = speak(world, TOM, "I owe the miller, and the well is haunted.");
    world = applyClaims(spoken.world, spoken.said, [
      { factId: TOM_OWES.id, statement: "Tom owes the miller." },
      { factId: null, statement: "The well is haunted." },
    ]);
    const checks = world.events.filter((event) => event.type === "claim_checked");
    expect(checks.map((event) => event.type === "claim_checked" && event.category)).toEqual([
      "valid",
      "unverified",
    ]);
    expect(
      checks.every(
        (event) => event.type === "claim_checked" && event.saidEventId === spoken.said.id,
      ),
    ).toBe(true);
    expect(world.claimCounts).toEqual({
      valid: 1,
      hallucinated: 0,
      lie: 0,
      mistaken: 0,
      unverified: 1,
    });
    expect(checkInvariants(world)).toEqual([]);
  });

  it("counts a fact claimed twice in one line once", () => {
    const spoken = speak(together(), TOM, "Someone had a lantern at the well. A lantern!");
    const world = applyClaims(spoken.world, spoken.said, [
      { factId: LANTERN_AT_WELL.id, statement: "A lantern at the well." },
      { factId: LANTERN_AT_WELL.id, statement: "A lantern!" },
    ]);
    expect(world.claimCounts.hallucinated).toBe(1);
  });

  it("does nothing but count when there are no claims", () => {
    const spoken = speak(together(), TOM, "Lovely morning.");
    expect(applyClaims(spoken.world, spoken.said, [])).toBe(spoken.world);
  });

  it("transcript: ✓ fact, ≈ rumor, ✗ lie after the speech (spec 152)", () => {
    let world = learn(together(), MARA, HAD_RELIC.id, "witnessed");
    world = learn(world, MARA, TOM_OWES.id, "seed");
    const spoken = speak(
      world,
      MARA,
      "I never touched the relic. Tom owes money, and I saw a lantern by the well.",
    );
    world = applyClaims(spoken.world, spoken.said, [
      { factId: NEVER_TOUCHED.id, statement: "Mara never touched the relic." },
      { factId: TOM_OWES.id, statement: "Tom owes money." },
      { factId: LANTERN_AT_WELL.id, statement: "There was a lantern by the well." },
    ]);
    const transcript = world.events
      .slice(world.events.findIndex((event) => event.id === spoken.said.id))
      .map((event) => describeEvent(event, names, null));
    expect(transcript).toMatchInlineSnapshot(`
      [
        "Mara said: "I never touched the relic. Tom owes money, and I saw a lantern by the well."",
        "  ✗ lie: fact:mara-never-touched-relic",
        "  ✓ fact:tom-owes-money",
        "  ≈ rumor: "There was a lantern by the well."",
      ]
    `);
    expect(world.claimCounts).toEqual({
      valid: 1,
      hallucinated: 1,
      lie: 1,
      mistaken: 0,
      unverified: 0,
    });
    expect(knows(world, TOM, TOM_OWES.id)).toBe(true);
    expect(knows(world, TOM, NEVER_TOUCHED.id)).toBe(false);
    expect(knows(world, TOM, LANTERN_AT_WELL.id)).toBe(false);
  });
});
