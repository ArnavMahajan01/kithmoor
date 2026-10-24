import { z } from "zod";
/** Shared slot names; importing this schema never opens browser storage in the worker. */
export const SaveSlotSchema = z.enum(["manual-1", "manual-2", "manual-3", "auto"]);
export type SaveSlot = z.infer<typeof SaveSlotSchema>;
