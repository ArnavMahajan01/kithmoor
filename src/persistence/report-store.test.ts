import "fake-indexeddb/auto";
import { IDBDatabase } from "fake-indexeddb";
import { deleteDB, openDB } from "idb";
import { expect, it, vi } from "vitest";
import { createReportStore } from "./report-store";
const report = {
  line: {
    text: "The chapel is quiet.",
    npcId: "npc:mara",
    eventId: "evt:1",
    time: { day: 1, minute: 360 },
    generation: { promptVersion: "reply@4", callId: "call:7" },
  },
  category: "other",
  note: "A voice issue",
  reportedAt: "2026-10-25T00:00:00Z",
};
it("commits reports across connections and exports only the selected line and review metadata", async () => {
  const name = "report-store-persist-test",
    store = createReportStore(name);
  try {
    expect(await store.capture(report)).toEqual({ ok: true, value: undefined });
    await store.close();
    const reopened = createReportStore(name);
    const exported = await reopened.exportJson();
    expect(exported.ok && JSON.parse(exported.value)).toEqual({ version: 1, reports: [report] });
    expect(await reopened.capture({ ...report, note: "x".repeat(1001) })).toMatchObject({
      ok: false,
    });
    expect(await reopened.list()).toEqual({ ok: true, value: [report] });
    await reopened.close();
  } finally {
    await store.close();
    await deleteDB(name);
  }
});
it("does not claim success for a failed write or silently export corrupt rows", async () => {
  const name = "report-store-failure-test",
    store = createReportStore(name);
  try {
    await store.capture(report);
    const spy = vi.spyOn(IDBDatabase.prototype, "transaction").mockImplementationOnce(() => {
      throw new DOMException("Quota", "QuotaExceededError");
    });
    expect(await store.capture(report)).toMatchObject({ ok: false });
    spy.mockRestore();
    const db = await openDB(name, 1);
    await db.add("reports", { corrupt: true });
    expect(await store.exportJson()).toMatchObject({ ok: false });
    expect(await db.count("reports")).toBe(2);
    db.close();
  } finally {
    vi.restoreAllMocks();
    await store.close();
    await deleteDB(name);
  }
});
