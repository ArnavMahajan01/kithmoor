import { describe, expect, it } from "vitest";
import { advanceTime } from "../clock";
import { CONVERSATION_CONFIG } from "./config";
import { cooledDown, lastTalked, pairKey, recordTalked } from "./cooldown";
import { atChapel, ELDA, MARA, TOM } from "./test-support";

describe("conversation cooldown (spec 154)", () => {
  it("is 3 game hours by default", () => {
    expect(CONVERSATION_CONFIG.cooldownMinutes).toBe(180);
  });

  it("the pair key is the same in either order", () => {
    expect(pairKey(TOM, MARA)).toBe(pairKey(MARA, TOM));
    expect(pairKey(MARA, TOM)).toBe("npc:mara|npc:tom");
  });

  it("a pair who never talked may talk", () => {
    const world = atChapel(MARA, TOM);
    expect(lastTalked(world, MARA, TOM)).toBeNull();
    expect(cooledDown(world, MARA, TOM)).toBe(true);
  });

  it("records every pair in a conversation, and only those pairs", () => {
    const world = recordTalked(atChapel(MARA, TOM, ELDA), [MARA, TOM, ELDA]);
    expect(Object.keys(world.conversationCooldowns).sort()).toEqual([
      "npc:elda|npc:mara",
      "npc:elda|npc:tom",
      "npc:mara|npc:tom",
    ]);
    const two = recordTalked(atChapel(MARA, TOM), [MARA, TOM]);
    expect(cooledDown(two, MARA, ELDA)).toBe(true);
    expect(cooledDown(two, MARA, TOM)).toBe(false);
  });

  it("a config value other than the default is honoured", () => {
    const world = recordTalked(atChapel(MARA, TOM), [MARA, TOM]);
    const later = { ...world, time: advanceTime(world.time, 60) };
    expect(cooledDown(later, MARA, TOM, 60)).toBe(true);
    expect(cooledDown(later, MARA, TOM)).toBe(false);
  });
});
