import "fake-indexeddb/auto";
import { IDBDatabase } from "fake-indexeddb";
import { deleteDB } from "idb";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSaveStore, type SaveStore } from "./idb-store";
let serial = 0;
const opened: { name: string; store: SaveStore }[] = [];
function fresh() {
  const name = `kithmoor-save-test-${++serial}`,
    store = createSaveStore(name);
  opened.push({ name, store });
  return { name, store };
}
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  for (const { name, store } of opened.splice(0)) {
    await store.close();
    await deleteDB(name);
  }
});
describe("IndexedDB save store", () => {
  it("lists, reads, replaces and deletes independent slots, persisting across connections", async () => {
    const { name, store } = fresh();
    expect(await store.list()).toEqual({ ok: true, value: [] });
    expect(await store.get("manual-1")).toEqual({ ok: true, value: undefined });
    expect(await store.put("manual-1", "first")).toEqual({ ok: true, value: undefined });
    await store.put("auto", "dawn");
    await store.put("manual-1", "replacement");
    expect(await store.list()).toEqual({
      ok: true,
      value: [
        { slot: "auto", data: "dawn" },
        { slot: "manual-1", data: "replacement" },
      ],
    });
    await store.close();
    const reopened = createSaveStore(name);
    expect(await reopened.get("manual-1")).toEqual({ ok: true, value: "replacement" });
    await reopened.delete("manual-1");
    expect(await reopened.get("manual-1")).toEqual({ ok: true, value: undefined });
    expect(await reopened.get("auto")).toEqual({ ok: true, value: "dawn" });
    await reopened.close();
  });
  it("reports a failed write and preserves the previous slot", async () => {
    const { store } = fresh();
    await store.put("manual-2", "keep me");
    const transaction = vi
      .spyOn(IDBDatabase.prototype, "transaction")
      .mockImplementationOnce(() => {
        throw new DOMException("Quota exceeded", "QuotaExceededError");
      });
    const result = await store.put("manual-2", "new value");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("Quota exceeded");
    transaction.mockRestore();
    expect(await store.get("manual-2")).toEqual({ ok: true, value: "keep me" });
  });
  it("returns a storage error when IndexedDB is unavailable", async () => {
    const { store } = fresh();
    vi.stubGlobal("indexedDB", undefined);
    const result = await store.list();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("Save storage is unavailable");
  });
});
