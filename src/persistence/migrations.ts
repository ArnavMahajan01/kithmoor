import { z } from "zod";
import { err, ok, type Result } from "@shared/result";
import { SAVE_VERSION } from "./save-schema";
export type SaveMigration = (value: unknown) => Result<unknown, string>;
/** Keyed by source version. Register one pure step for each future version increment. */
export const SAVE_MIGRATIONS: ReadonlyMap<number, SaveMigration> = new Map();
const VersionSchema = z.object({ version: z.number().int().positive() });
/** Dispatch before current-world validation. Each step must advance exactly one version. */
export function migrateSave(
  value: unknown,
  targetVersion = SAVE_VERSION,
  steps = SAVE_MIGRATIONS,
): Result<unknown, string> {
  const header = VersionSchema.safeParse(value);
  if (!header.success) return err("This save can't be loaded: missing or invalid save version.");
  let version = header.data.version,
    current = value;
  if (version > targetVersion)
    return err("This save was made by a newer version of Kithmoor. Update the game to load it.");
  while (version < targetVersion) {
    const step = steps.get(version);
    if (!step) return err(`This save can't be loaded: no migration from version ${version}.`);
    let next: Result<unknown, string>;
    try {
      next = step(current);
    } catch {
      return err(`This save can't be loaded: migration from version ${version} failed.`);
    }
    if (!next.ok) return next;
    const nextHeader = VersionSchema.safeParse(next.value);
    if (!nextHeader.success || nextHeader.data.version !== version + 1)
      return err("This save can't be loaded: invalid migration version step.");
    current = next.value;
    version = nextHeader.data.version;
  }
  return ok(current);
}
