import { expect, it } from "vitest";
import { ALL_NPCS, ELDA, JORY, LUNE } from "@content/npcs";
import { createWorkerHost } from "./worker-host";
import { startingWorld, profilesForWorld } from "./starting-world";
import type { FromWorker } from "./protocol";
import { createMockBrain } from "@brain/adapters/mock";
import { hashWorld } from "@sim/hash";
it("starts the full cast by default with composed relationships and preserves the explicit starter world", () => {
  const full = startingWorld(42, "stolen-relic"),
    starter = startingWorld(42, "stolen-relic", "starter");
  expect(Object.keys(full.npcs)).toHaveLength(10);
  expect(Object.keys(starter.npcs)).toHaveLength(3);
  expect(profilesForWorld(full)).toEqual(ALL_NPCS);
  expect(profilesForWorld(starter)).toHaveLength(3);
  expect(full.relationships[ELDA]?.[JORY]?.affection).toBe(7);
  expect(full.npcs[LUNE]?.offMap).toBe(true);
  expect(hashWorld(startingWorld(42, "stolen-relic"))).toBe(hashWorld(full));
  const posted: FromWorker[] = [];
  const host = createWorkerHost({
    post: (m) => posted.push(m),
    createBrain: () => ({ brain: createMockBrain({}), model: "offline", provider: "mock" }),
  });
  host.receive({ type: "init", seed: 42, mystery: "stolen-relic" });
  const ready = posted.find((m) => m.type === "ready"),
    snapshot = posted.find((m) => m.type === "snapshot");
  expect(ready?.type === "ready" && ready.people.length).toBe(10);
  expect(snapshot?.type === "snapshot" && snapshot.snapshot.actors.length).toBe(9);
});
