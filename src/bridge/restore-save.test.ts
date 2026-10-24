import { expect, it } from "vitest";
import { createCachedEmbedder } from "@brain/embeddings/cache";
import { createMockEmbedder } from "@brain/embeddings/mock";
import { createMockBrain } from "@brain/adapters/mock";
import { serializeSave } from "@persistence/serialize";
import { createLogger } from "@shared/logger";
import { createWorkerHost } from "./worker-host";
import { startingWorld } from "./starting-world";
import type { FromWorker } from "./protocol";

it("restores matching embedding vectors and rejects a different model before swapping the world", async () => {
  const source = createCachedEmbedder(createMockEmbedder());
  await source.embed(["The lantern at the well"]);
  const cache = createCachedEmbedder(createMockEmbedder()),
    messages: FromWorker[] = [];
  const host = createWorkerHost({
    embeddingCache: cache,
    post: (message) => messages.push(message),
    createBrain: () => ({ brain: createMockBrain(() => undefined), model: "mock" }),
    logger: createLogger("test", { sink: () => {} }),
  });
  host.receive({ type: "init", seed: 42, mystery: "stolen-relic" });
  const world = startingWorld(42, "stolen-relic"),
    save = serializeSave(world, { embeddingCache: source.serialize() });
  expect(save.ok).toBe(true);
  if (!save.ok) return;
  host.receive({ type: "load", data: save.value });
  expect(cache.serialize()).toEqual(source.serialize());
  const before = host.world();
  const wrong = serializeSave(world, {
    embeddingCache: { ...source.serialize(), model: "a different embedding model" },
  });
  if (!wrong.ok) throw new Error(wrong.error);
  host.receive({ type: "load", data: wrong.value });
  expect(host.world()).toBe(before);
  expect(messages.at(-1)?.type).toBe("loadFailed");
});
