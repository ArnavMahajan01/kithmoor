import { describe, expect, it } from "vitest";
import { brainError } from "@brain/errors";
import { createMockEmbedder, mockEmbedding } from "@brain/embeddings/mock";
import type { Embedder } from "@brain/embeddings/types";
import { err } from "@shared/result";
import { PLAYER } from "@sim/actors";
import { memoriesOf } from "@sim/memory/store";
import { perceive } from "@sim/perception";
import { buildNames } from "@sim/perception-text";
import { castList } from "../cast";
import { captureLogger, cast, CHAPEL, mara, moveNpc, tom, world } from "../test-support";
import { recall, recallQueryText } from "./recall";
import { RETRIEVAL_CONFIG, retrieveMemories, scoreMemories } from "./retrieve";
import { record, remembering } from "./test-support";
import { createMemoryVectors } from "./vectors";

const now = { day: 2, minute: 600 };

describe("scoreMemories", () => {
  it("defaults to k = 8 and equal weights", () => {
    expect(RETRIEVAL_CONFIG).toEqual({
      k: 8,
      weights: { recency: 1, importance: 1, relevance: 1 },
    });
  });

  it("ranks by the weighted sum of min-max scaled recency, importance and relevance", () => {
    const fresh = record(mara, "fresh", now, { importance: 2 });
    const big = record(mara, "big", { day: 1, minute: 0 }, { importance: 10 });
    const middle = record(mara, "middle", { day: 2, minute: 0 }, { importance: 3 });
    const ranked = scoreMemories([fresh, big, middle], { now, vector: null });
    expect(ranked.map((s) => s.memory.text)).toEqual(["fresh", "big", "middle"]);
    expect(ranked[0]).toMatchObject({ recency: 1, importance: 2, relevance: 0.5 });

    const byImportance = scoreMemories(
      [fresh, big, middle],
      { now, vector: null },
      { weights: { recency: 0 } },
    );
    expect(byImportance.map((s) => s.memory.text)).toEqual(["big", "middle", "fresh"]);
  });

  it("lets relevance decide between otherwise equal memories", () => {
    const vectors = new Map([
      ["relic", mockEmbedding("relic chapel")],
      ["ale", mockEmbedding("ale tavern")],
    ]);
    const relic = record(mara, "relic", now);
    const ale = record(mara, "ale", now);
    const ranked = scoreMemories(
      [ale, relic],
      { now, vector: mockEmbedding("the relic in the chapel") },
      { vectorOf: (id) => vectors.get(id === relic.id ? "relic" : "ale") },
    );
    expect(ranked.map((s) => s.memory.text)).toEqual(["relic", "ale"]);
  });

  it("breaks ties newest first, then by id, so the order never depends on input order", () => {
    const a = record(mara, "a", { day: 1, minute: 10 });
    const b = record(mara, "b", { day: 1, minute: 20 });
    const c = record(mara, "c", { day: 1, minute: 20 });
    const order = (list: (typeof a)[]) =>
      scoreMemories(list, { now, vector: null }).map((s) => s.memory.text);
    expect(order([a, b, c])).toEqual(order([c, a, b]));
    expect(order([a, b, c])[2]).toBe("a");
  });
});

describe("retrieveMemories", () => {
  it("returns the top k of the villager's memories, and only theirs", () => {
    let w = remembering(world(), mara, [
      ["One.", { day: 1, minute: 360 }],
      ["Two.", { day: 1, minute: 370 }, { importance: 9 }],
      ["Three.", { day: 1, minute: 380 }],
    ]);
    w = remembering(w, tom, [["Tom's.", { day: 1, minute: 390 }, { importance: 10 }]]);
    const top = retrieveMemories(w, mara, { now: w.time, vector: null }, 2);
    expect(top.map((m) => m.text)).toEqual(["Two.", "Three."]);
    expect(retrieveMemories(w, mara, { now: w.time, vector: null }, 0)).toEqual([]);
    expect(() => retrieveMemories(w, mara, { now: w.time, vector: null }, -1)).toThrow(RangeError);
  });

  it("top-k order is deterministic with the mock embedder", async () => {
    const texts = Array.from(
      { length: 30 },
      (_, i) => `Memory ${i % 7} about ${["the relic", "fishing", "ale", "the chapel"][i % 4]}.`,
    );
    let w = world();
    w = remembering(
      w,
      mara,
      texts.map(
        (text, i) => [text, { day: 1, minute: 360 + i }, { importance: 1 + (i % 10) }] as const,
      ),
    );
    const run = async () => {
      const vectors = createMemoryVectors(createMockEmbedder());
      return (
        await recall(w, mara, perceive(w, mara), buildNames(w, castList(cast)), { vectors })
      ).map((m) => m.id);
    };
    const first = await run();
    expect(first).toHaveLength(8);
    expect(await run()).toEqual(first);
  });
});

describe("recall", () => {
  const names = (w: ReturnType<typeof world>) => buildNames(w, castList(cast));

  it("builds the query from the place, people, things, carried items, speech and intent, in names only", () => {
    let w = moveNpc(moveNpc(world(), mara, CHAPEL), tom, CHAPEL);
    w = {
      ...w,
      npcs: { ...w.npcs, [mara]: { ...w.npcs[mara]!, currentIntent: "light the candles" } },
    };
    const text = recallQueryText(perceive(w, mara), names(w), "light the candles");
    expect(text).toBe(
      "At The Chapel. With Tom. Seeing Candle, Prayer Book, Reliquary. Carrying Chapel Key. Trying to: light the candles.",
    );
    expect(text).not.toMatch(/(npc|obj|loc):/);
    expect(text).not.toContain(PLAYER);
  });

  it("brings nothing to mind for a villager with no memories, without embedding anything", async () => {
    const asked: string[][] = [];
    const embedder: Embedder = {
      model: "m",
      embed: (t) => (asked.push([...t]), createMockEmbedder().embed(t)),
    };
    const w = world();
    expect(
      await recall(w, mara, perceive(w, mara), names(w), {
        vectors: createMemoryVectors(embedder),
      }),
    ).toEqual([]);
    expect(asked).toEqual([]);
  });

  it("without vectors, ranks by recency and importance alone", async () => {
    const w = remembering(world(), mara, [
      ["Old but big.", { day: 1, minute: 360 }, { importance: 10 }],
      ["New and small.", { day: 1, minute: 360 }, { importance: 1 }],
    ]);
    const top = await recall(w, mara, perceive(w, mara), names(w), { k: 1 });
    expect(top.map((m) => m.text)).toEqual(["Old but big."]);
  });

  it("embeds new memories into the store, and falls back calmly if embedding fails", async () => {
    const w = remembering(world(), mara, [["Tom fished.", { day: 1, minute: 360 }]]);
    const vectors = createMemoryVectors(createMockEmbedder());
    await recall(w, mara, perceive(w, mara), names(w), { vectors });
    expect(vectors.get(memoriesOf(w, mara)[0]!.id)).toBeDefined();

    const logger = captureLogger();
    const down: Embedder = {
      model: "m",
      embed: () => Promise.resolve(err(brainError("timeout", "slow"))),
    };
    const top = await recall(w, mara, perceive(w, mara), names(w), {
      vectors: createMemoryVectors(down),
      logger,
    });
    expect(top.map((m) => m.text)).toEqual(["Tom fished."]);
    expect(logger.warnings).toHaveLength(2);
  });
});
