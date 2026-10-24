import { z } from "zod";
import type { SaveStore } from "@persistence/idb-store";
import { SaveSlotSchema } from "@persistence/save-slot";
import { SaveSchema } from "@persistence/save-schema";
import { deserializeSave } from "@persistence/serialize";
import { ok, type Result } from "@shared/result";

/** Only display metadata reaches the slot picker, never a world's hidden mystery facts. */
export const SaveSlotSummarySchema = z.strictObject({
  slot: SaveSlotSchema,
  problem: z.string().optional(),
  status: z.enum(["empty", "valid", "invalid"]),
  savedAt: z.iso.datetime().nullable(),
  meta: SaveSchema.shape.meta.nullable(),
});
export type SaveSlotSummary = z.infer<typeof SaveSlotSummarySchema>;
/** Validate each stored world once to build the four-slot display. O(total stored save size). */
export async function listSaveSlots(store: SaveStore): Promise<Result<SaveSlotSummary[], string>> {
  const listed = await store.list();
  if (!listed.ok) return listed;
  const entries = new Map(listed.value.map((entry) => [entry.slot, entry.data]));
  return ok(
    SaveSlotSchema.options.map((slot): SaveSlotSummary => {
      const data = entries.get(slot);
      if (!entries.has(slot)) return { slot, status: "empty", savedAt: null, meta: null };
      const save = typeof data === "string" ? deserializeSave(data) : null;
      return save?.ok
        ? { slot, status: "valid", savedAt: save.value.savedAt, meta: save.value.meta }
        : {
            slot,
            status: "invalid",
            savedAt: null,
            meta: null,
            ...(save && !save.ok && save.error.includes("newer version")
              ? { problem: "This save needs a newer version of Kithmoor." }
              : {}),
          };
    }),
  );
}
