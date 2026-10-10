import { describe, expect, it } from "vitest";
import { locationId, objectId } from "@shared/ids";
import type { Action } from "@sim/actions/types";
import { cast, elda, mara, tom, world } from "../test-support";
import { buildNameBook, describeProposedStep, mapPlan } from "./map-plan";
import type { ProposedStep } from "./schema";

const w = world();
const chapel = locationId("loc:chapel");
const candle = objectId("obj:candle");

describe("mapPlan", () => {
  it("maps a fully understood plan, resolving names to ids", () => {
    const proposed: ProposedStep[] = [
      { type: "move_to", place: "the chapel" },
      { type: "pick_up", object: "Candle" },
      { type: "say", text: "Good morning.", to: "Tom" },
      { type: "wait", minutes: 30, activity: "praying" },
    ];
    expect(mapPlan(proposed, w, mara, cast)).toEqual({
      actions: [
        { type: "move_to", to: chapel },
        { type: "pick_up", objectId: candle },
        { type: "say", text: "Good morning.", to: tom },
        { type: "wait", minutes: 30, activity: "praying" },
      ],
      unmapped: [],
      problem: null,
    });
  });

  it("stops at the first step with a name it cannot resolve, and leaves the rest unmapped", () => {
    const proposed: ProposedStep[] = [
      { type: "move_to", place: "chapel" },
      { type: "pick_up", object: "sword" },
      { type: "wait", minutes: 10 },
    ];
    const mapped = mapPlan(proposed, w, mara, cast);
    expect(mapped.actions).toEqual([{ type: "move_to", to: chapel }]);
    expect(mapped.unmapped).toEqual(proposed.slice(1));
    expect(mapped.problem).toBe('nothing called "sword"');
  });

  it("does not skip a bad step to reach a later good one (order matters)", () => {
    const mapped = mapPlan(
      [
        { type: "move_to", place: "the moon" },
        { type: "move_to", place: "chapel" },
      ],
      w,
      mara,
      cast,
    );
    expect(mapped.actions).toEqual([]);
    expect(mapped.problem).toBe('no place called "the moon"');
    expect(mapped.unmapped).toHaveLength(2);
  });

  it("maps an empty plan to nothing", () => {
    expect(mapPlan([], w, mara, cast)).toEqual({ actions: [], unmapped: [], problem: null });
  });

  it("understands aliases from content", () => {
    const mapped = mapPlan(
      [
        { type: "move_to", place: "the pub" },
        { type: "pick_up", object: "the loaf" },
      ],
      w,
      mara,
      cast,
    );
    expect(mapped.actions).toEqual([
      { type: "move_to", to: locationId("loc:tavern") },
      { type: "pick_up", objectId: objectId("obj:bread") },
    ]);
  });

  it("understands home as the speaker's own home", () => {
    for (const written of ["home", "back home", "my home", "my cottage", "My House"]) {
      expect(mapPlan([{ type: "move_to", place: written }], w, tom, cast).actions, written).toEqual(
        [{ type: "move_to", to: locationId("loc:cottage-tom") }],
      );
    }
    expect(mapPlan([{ type: "move_to", place: "home" }], w, elda, cast).actions).toEqual([
      { type: "move_to", to: locationId("loc:cottage-elda") },
    ]);
  });

  it("treats a name that fits several things as unmapped", () => {
    const mapped = mapPlan([{ type: "move_to", place: "cottage" }], w, mara, cast);
    expect(mapped.actions).toEqual([]);
    expect(mapped.problem).toBe('no place called "cottage"');
  });

  it("finds villagers by name or role, and the player", () => {
    const mapped = mapPlan(
      [
        { type: "give", object: "chapel key", to: "the fisherman" },
        { type: "give", object: "key", to: "the newcomer" },
      ],
      w,
      mara,
      cast,
    );
    expect(mapped.actions).toEqual([
      { type: "give", objectId: objectId("obj:chapel-key"), to: tom },
      { type: "give", objectId: objectId("obj:chapel-key"), to: "player" },
    ]);
  });

  it("maps drop with and without a container", () => {
    expect(
      mapPlan(
        [
          { type: "drop", object: "candle" },
          { type: "drop", object: "candle", into: "reliquary" },
        ],
        w,
        mara,
        cast,
      ).actions,
    ).toEqual([
      { type: "drop", objectId: candle },
      { type: "drop", objectId: candle, into: objectId("obj:reliquary") },
    ]);
    expect(mapPlan([{ type: "drop", object: "candle", into: "box" }], w, mara, cast).problem).toBe(
      'nothing called "box"',
    );
  });

  it("refuses a say with nothing in it or an unknown listener", () => {
    expect(mapPlan([{ type: "say", text: "   " }], w, mara, cast).problem).toBe("nothing to say");
    expect(mapPlan([{ type: "say", text: "Hi", to: "Gareth" }], w, mara, cast).problem).toBe(
      'nobody called "Gareth"',
    );
  });

  describe("use", () => {
    const bucket = objectId("obj:bucket");
    const use = (on?: string): Action[] =>
      mapPlan(
        [{ type: "use", object: "bucket", ...(on === undefined ? {} : { on }) }],
        w,
        mara,
        cast,
      ).actions as Action[];

    it("uses a thing on the place by default", () => {
      expect(use()).toEqual([{ type: "use", objectId: bucket }]);
    });

    it("uses a thing on another thing, a person, or oneself", () => {
      expect(use("the well")).toEqual([{ type: "use", objectId: bucket }]); // a place: the default target
      expect(use("reliquary")).toEqual([
        { type: "use", objectId: bucket, targetId: objectId("obj:reliquary") },
      ]);
      expect(use("Tom")).toEqual([{ type: "use", objectId: bucket, targetId: tom }]);
      for (const written of ["myself", "me", "yourself", "Myself"]) {
        expect(use(written), written).toEqual([{ type: "use", objectId: bucket, targetId: mara }]);
      }
    });

    it("cannot use a thing on something that does not exist", () => {
      const mapped = mapPlan([{ type: "use", object: "bucket", on: "dragon" }], w, mara, cast);
      expect(mapped.problem).toBe('nothing called "dragon" to use it on');
    });
  });

  it("does not offer an object that is gone", () => {
    const used = {
      ...w,
      placements: { ...w.placements, [objectId("obj:bread")]: { gone: true as const } },
    };
    expect(mapPlan([{ type: "pick_up", object: "bread" }], used, mara, cast).actions).toEqual([]);
    expect(mapPlan([{ type: "pick_up", object: "bread" }], w, mara, cast).actions).toHaveLength(1);
  });

  it("changes nothing", () => {
    const copy = structuredClone(w);
    mapPlan([{ type: "move_to", place: "chapel" }], w, mara, cast);
    expect(w).toEqual(copy);
  });
});

describe("buildNameBook", () => {
  it("lists every place, every object, every villager (by role too), and the player", () => {
    const book = buildNameBook(w, cast);
    expect(book.locations).toHaveLength(10);
    expect(book.objects).toHaveLength(15);
    expect(book.actors.map((a) => a.id)).toEqual([elda, mara, tom, "player"]);
    expect(book.actors.find((a) => a.id === tom)?.aliases).toEqual(["Fisherman"]);
  });

  it("is sorted by id so ties break the same way every time", () => {
    const ids = buildNameBook(w, cast).objects.map((o) => o.id);
    expect(ids).toEqual([...ids].sort());
  });
});

describe("describeProposedStep", () => {
  it("says each kind of step in the model's own words", () => {
    const steps: ProposedStep[] = [
      { type: "move_to", place: "the chapel" },
      { type: "pick_up", object: "rope" },
      { type: "drop", object: "rope" },
      { type: "drop", object: "rope", into: "basket" },
      { type: "give", object: "bread", to: "Tom" },
      { type: "say", text: "Hi" },
      { type: "say", text: "Hi", to: "Tom" },
      { type: "use", object: "bucket" },
      { type: "use", object: "bucket", on: "the well" },
      { type: "wait", minutes: 30 },
      { type: "wait", minutes: 30, activity: "fishing" },
    ];
    expect(steps.map(describeProposedStep)).toEqual([
      "walk to the chapel",
      "pick up rope",
      "put down rope",
      "put down rope in basket",
      "give bread to Tom",
      'say "Hi"',
      'say "Hi" to Tom',
      "use bucket",
      "use bucket on the well",
      "wait 30 minutes",
      "wait 30 minutes, fishing",
    ]);
  });
});
