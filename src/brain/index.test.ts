import { describe, expect, expectTypeOf, it } from "vitest";
import { z } from "zod";
import * as brain from "./index";
import type { Brain, Priority, ThinkRequest, ThinkResult } from "./index";

describe("the brain's public surface (src/brain/index.ts)", () => {
  it("exports the contract, the adapters, the queue, the log, and the embedders", () => {
    for (const name of [
      "PRIORITIES",
      "createAdapterBrain",
      "createMockBrain",
      "createOllamaBrain",
      "createReplayBrain",
      "createQueuedBrain",
      "createBrainQueue",
      "withCallLog",
      "createMemoryCallLog",
      "createBrain",
      "checkBrainHealth",
      "warmUpBrain",
      "parseModelOutput",
      "toJsonSchema",
      "chatCompletion",
      "estimateTokens",
      "fitToBudget",
      "createMockEmbedder",
      "createOllamaEmbedder",
      "createCachedEmbedder",
      "cosineSimilarity",
    ] as const) {
      expect(brain[name], name).toBeTypeOf(name === "PRIORITIES" ? "object" : "function");
    }
  });

  it("keeps Node-only code out of the browser-facing index", () => {
    expect(Object.keys(brain)).not.toContain("createFileCallLog");
    expect(Object.keys(brain)).not.toContain("startFakeOllama");
  });

  it("orders priorities from most to least urgent", () => {
    expect(brain.PRIORITIES).toEqual(["player", "near", "far", "background"]);
    expectTypeOf<Priority>().toEqualTypeOf<"player" | "near" | "far" | "background">();
  });

  it("gives a request a typed answer", () => {
    type Reply = { intent: string };
    expectTypeOf<ThinkRequest<Reply>["schema"]>().toEqualTypeOf<z.ZodType<Reply>>();
    expectTypeOf<Brain["think"]>().toBeFunction();
    expectTypeOf<ThinkResult<Reply>>().not.toBeAny();
  });
});
