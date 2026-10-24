import { z } from "zod";
import { EmbeddingCacheDataSchema } from "@brain/embeddings/cache";
import { idSchema } from "@shared/id-schemas";
import { RngStateSchema, WorldSchema } from "./world-schema";

export const SAVE_VERSION = 1;
/** Versioned JSON envelope. Wall-clock time belongs to persistence, never to sim rules. */
export const SaveSchema = z
  .strictObject({
    version: z.literal(SAVE_VERSION),
    savedAt: z.iso.datetime(),
    world: WorldSchema,
    rngState: RngStateSchema,
    embeddingCache: EmbeddingCacheDataSchema.optional(),
    meta: z.strictObject({
      day: z.number().int().positive(),
      location: idSchema("loc"),
      mysteryId: z.string().min(1).nullable(),
    }),
  })
  .superRefine((save, ctx) => {
    if (save.rngState.some((word, i) => word !== save.world.rngState[i]))
      ctx.addIssue({ code: "custom", message: "Save RNG does not match world RNG" });
    if (
      save.meta.day !== save.world.time.day ||
      save.meta.location !== save.world.player.location ||
      save.meta.mysteryId !== (save.world.mystery?.seedId ?? null)
    )
      ctx.addIssue({ code: "custom", message: "Save metadata does not match world" });
  });
export type Save = z.infer<typeof SaveSchema>;
