import { describe, expect, it } from "vitest";
import { good, placeActor } from "../actions/test-support";
import { execMoveTo } from "../actions/move-to";
import { execWait } from "../actions/wait";
import { startThinking } from "../thinking";
import { advanceTime } from "../clock";
import { recordTalked } from "./cooldown";
import { findEncounters } from "./encounters";
import { startConversation } from "./session";
import { atChapel, CHAPEL, ELDA, MARA, SQUARE, TOM } from "./test-support";

describe("findEncounters (spec 153)", () => {
  it("finds nobody when everyone is at home", () => {
    expect(findEncounters(atChapel())).toEqual([]);
  });

  it("finds every free pair at the same place, in id order", () => {
    expect(findEncounters(atChapel(MARA, TOM, ELDA))).toEqual([
      { a: ELDA, b: MARA },
      { a: ELDA, b: TOM },
      { a: MARA, b: TOM },
    ]);
  });

  it("skips anyone busy, walking, thinking, or already talking", () => {
    const world = atChapel(MARA, TOM, ELDA);
    expect(findEncounters(good(execWait(world, ELDA, 30)).world)).toEqual([{ a: MARA, b: TOM }]);
    expect(findEncounters(good(execMoveTo(world, ELDA, SQUARE)).world)).toEqual([
      { a: MARA, b: TOM },
    ]);
    expect(findEncounters(startThinking(world, ELDA))).toEqual([{ a: MARA, b: TOM }]);
    const talking = startConversation(world, MARA, [TOM], CHAPEL).world;
    expect(findEncounters(talking)).toEqual([]);
  });

  it("skips pairs at different places", () => {
    expect(findEncounters(placeActor(atChapel(MARA, TOM), TOM, SQUARE))).toEqual([]);
  });

  it("skips a pair still cooling down (spec 154), and finds them again 3 hours later", () => {
    const talked = recordTalked(atChapel(MARA, TOM), [MARA, TOM]);
    expect(findEncounters(talked)).toEqual([]);
    const almost = { ...talked, time: advanceTime(talked.time, 179) };
    expect(findEncounters(almost)).toEqual([]);
    const later = { ...talked, time: advanceTime(talked.time, 180) };
    expect(findEncounters(later)).toEqual([{ a: MARA, b: TOM }]);
  });
});
