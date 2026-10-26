import { createSaveStore } from "@persistence/idb-store";
import { compareStrings } from "@shared/records";
import { listSaveSlots, type SaveSlotSummary } from "./save-slots";
/** Most recent valid save, with a stable slot tie-break. O(S log S), S is at most four slots. */
export function latestTitleSave(slots: readonly SaveSlotSummary[]): SaveSlotSummary | null {
  return (
    [...slots]
      .filter((slot) => slot.status === "valid")
      .sort(
        (a, b) =>
          compareStrings(b.savedAt ?? "", a.savedAt ?? "") || compareStrings(a.slot, b.slot),
      )[0] ?? null
  );
}
/** Title metadata is read without creating a worker; the short-lived database connection is always closed. */
export async function listTitleSaves(): Promise<readonly SaveSlotSummary[]> {
  const store = createSaveStore();
  try {
    const result = await listSaveSlots(store);
    if (!result.ok) throw new Error(result.error);
    return result.value;
  } finally {
    await store.close();
  }
}
