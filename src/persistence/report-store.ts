import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { LineReportSchema, type LineReport } from "./line-report";
import { err, ok, type Result } from "@shared/result";

export const REPORT_DB_NAME = "kithmoor-reports";
interface ReportDatabase extends DBSchema {
  reports: { key: number; value: LineReport };
}
export interface ReportStore {
  capture(value: unknown): Promise<Result<void, string>>;
  list(): Promise<Result<LineReport[], string>>;
  exportJson(): Promise<Result<string, string>>;
  close(): Promise<void>;
}
/** Browser-local only. Capture commits before success; export validates every stored row. Time/space O(R) for export. */
export function createReportStore(name = REPORT_DB_NAME): ReportStore {
  let connection: Promise<IDBPDatabase<ReportDatabase>> | null = null;
  function db() {
    return (connection ??= openDB<ReportDatabase>(name, 1, {
      upgrade(database) {
        database.createObjectStore("reports", { autoIncrement: true });
      },
      blocking() {
        void connection?.then((database) => database.close());
        connection = null;
      },
      terminated() {
        connection = null;
      },
    }).catch((error: unknown) => {
      connection = null;
      throw error;
    }));
  }
  const store: ReportStore = {
    async capture(value) {
      const checked = LineReportSchema.safeParse(value);
      if (!checked.success) return err("The report is invalid. Check the category and note.");
      try {
        const tx = (await db()).transaction("reports", "readwrite");
        await Promise.all([tx.store.add(checked.data), tx.done]);
        return ok(undefined);
      } catch {
        return err("Report storage is unavailable. Your report has not been saved.");
      }
    },
    async list() {
      try {
        const values: unknown = await (await db()).getAll("reports");
        const checked = LineReportSchema.array().safeParse(values);
        return checked.success
          ? ok(checked.data)
          : err("Stored reports contain an invalid entry. Existing data has been preserved.");
      } catch {
        return err("Report storage is unavailable.");
      }
    },
    async exportJson() {
      const result = await store.list();
      return result.ok
        ? ok(JSON.stringify({ version: 1, reports: result.value }, null, 2))
        : result;
    },
    async close() {
      (await connection)?.close();
      connection = null;
    },
  };
  return store;
}
export const localReports = createReportStore();
