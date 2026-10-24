import { migrateSave } from "./migrations";
import { z } from "zod";
import type { EmbeddingCacheData } from "@brain/embeddings/cache";
import { err, ok, type Result } from "@shared/result";
import type { WorldState } from "@sim/world";
import { SaveSchema, SAVE_VERSION, type Save } from "./save-schema";

export interface SaveOptions {
  readonly savedAt?: string;
  readonly embeddingCache?: EmbeddingCacheData;
}
/** Validate and encode a complete save. Real time belongs only to this envelope. O(world + cache). */
export function serializeSave(
  world: WorldState,
  options: SaveOptions = {},
): Result<string, string> {
  const checked = SaveSchema.safeParse({
    version: SAVE_VERSION,
    savedAt: options.savedAt ?? new Date().toISOString(),
    world,
    rngState: world.rngState,
    ...(options.embeddingCache ? { embeddingCache: options.embeddingCache } : {}),
    meta: {
      day: world.time.day,
      location: world.player.location,
      mysteryId: world.mystery?.seedId ?? null,
    },
  });
  return checked.success ? ok(JSON.stringify(checked.data)) : err(z.prettifyError(checked.error));
}
/** External JSON is checked as a whole before a caller can replace a world. O(save size). */
export function deserializeSave(json: string): Result<Save, string> {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return err("This save can't be loaded: invalid JSON.");
  }
  const migrated = migrateSave(value);
  if (!migrated.ok) return migrated;
  const checked = SaveSchema.safeParse(migrated.value);
  return checked.success
    ? ok(checked.data)
    : err(`This save can't be loaded: ${z.prettifyError(checked.error)}`);
}
