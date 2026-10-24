import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { SaveSlotSchema, type SaveSlot } from "./save-slot";
export { SaveSlotSchema, type SaveSlot } from "./save-slot";
import { err, ok, type Result } from "@shared/result";

export const SAVE_DB_NAME = "kithmoor-saves";
interface SaveDatabase extends DBSchema {
  saves: { key: string; value: unknown };
}
export interface SaveEntry {
  readonly slot: SaveSlot;
  readonly data: unknown;
}
export interface SaveStore {
  list(): Promise<Result<SaveEntry[], string>>;
  get(slot: SaveSlot): Promise<Result<unknown, string>>;
  put(slot: SaveSlot, data: string): Promise<Result<void, string>>;
  delete(slot: SaveSlot): Promise<Result<void, string>>;
  close(): Promise<void>;
}
function storageError(error: unknown): string {
  return `Save storage is unavailable: ${error instanceof Error ? error.message : String(error)}`;
}
/** Main-thread browser storage only. Reads remain unknown until save validation. No sim imports. */
export function createSaveStore(name = SAVE_DB_NAME): SaveStore {
  let connection: Promise<IDBPDatabase<SaveDatabase>> | null = null;
  function database(): Promise<IDBPDatabase<SaveDatabase>> {
    if (!connection) {
      connection = openDB<SaveDatabase>(name, 1, {
        upgrade(db) {
          db.createObjectStore("saves");
        },
        blocking() {
          void connection?.then((db) => db.close());
          connection = null;
        },
        terminated() {
          connection = null;
        },
      }).catch((error: unknown) => {
        connection = null;
        throw error;
      });
    }
    return connection;
  }
  return {
    async list() {
      try {
        const db = await database(),
          tx = db.transaction("saves", "readonly");
        const [keys, values] = await Promise.all([
          tx.store.getAllKeys(),
          tx.store.getAll(),
          tx.done,
        ]);
        const entries: SaveEntry[] = [];
        keys.forEach((key, index) => {
          const slot = SaveSlotSchema.safeParse(key);
          if (slot.success) entries.push({ slot: slot.data, data: values[index] });
        });
        return ok(entries);
      } catch (error) {
        return err(storageError(error));
      }
    },
    async get(slot) {
      try {
        return ok(await (await database()).get("saves", slot));
      } catch (error) {
        return err(storageError(error));
      }
    },
    async put(slot, data) {
      try {
        const tx = (await database()).transaction("saves", "readwrite");
        await Promise.all([tx.store.put(data, slot), tx.done]);
        return ok(undefined);
      } catch (error) {
        return err(storageError(error));
      }
    },
    async delete(slot) {
      try {
        const tx = (await database()).transaction("saves", "readwrite");
        await Promise.all([tx.store.delete(slot), tx.done]);
        return ok(undefined);
      } catch (error) {
        return err(storageError(error));
      }
    },
    async close() {
      const pending = connection;
      connection = null;
      if (pending) (await pending).close();
    },
  };
}
