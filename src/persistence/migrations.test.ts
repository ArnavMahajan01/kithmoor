import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { ok, err } from "@shared/result";
import { migrateSave, type SaveMigration } from "./migrations";
import { deserializeSave, serializeSave } from "./serialize";
import { hashWorld } from "@sim/hash";
it("loads the immutable v1 fixture through migration dispatch and preserves its hash", () => {
  const json = readFileSync(new URL("./fixtures/v1.json", import.meta.url), "utf8");
  const restored = deserializeSave(json);
  expect(restored.ok).toBe(true);
  if (!restored.ok) return;
  const encoded = serializeSave(restored.value.world);
  if (!encoded.ok) throw new Error(encoded.error);
  const again = deserializeSave(encoded.value);
  expect(again.ok && hashWorld(again.value.world)).toBe(hashWorld(restored.value.world));
});
it("chains one-version steps and rejects missing, failed, looping and future versions", () => {
  const steps = new Map<number, SaveMigration>([
    [1, () => ok({ version: 2, note: "kept" })],
    [2, (value) => ok({ ...(value as object), version: 3 })],
  ]);
  expect(migrateSave({ version: 1 }, 3, steps)).toEqual(ok({ version: 3, note: "kept" }));
  expect(migrateSave({ version: 1 }, 2).ok).toBe(false);
  expect(migrateSave({ version: 1 }, 2, new Map([[1, () => err("failed")]]))).toEqual(
    err("failed"),
  );
  expect(migrateSave({ version: 1 }, 2, new Map([[1, () => ok({ version: 1 })]])).ok).toBe(false);
  const future = deserializeSave('{"version":2}');
  expect(!future.ok && future.error).toContain("newer version");
});
