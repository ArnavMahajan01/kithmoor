// The editor's remembered choices (panel sizes, navigation mode, graphics preset): this browser only, and every read
// and write survives storage being unavailable (a private window), falling back to the default.
const PREFIX = "kithmoor-editor:";

function read(key: string): string | null {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export const prefs = {
  get(key: string, fallback: string): string {
    return read(key) ?? fallback;
  },
  number(key: string, fallback: number): number {
    const n = Number(read(key));
    return read(key) !== null && Number.isFinite(n) ? n : fallback;
  },
  bool(key: string, fallback: boolean): boolean {
    const v = read(key);
    return v === null ? fallback : v === "true";
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(PREFIX + key, value);
    } catch {
      // Not remembered; the editor still works.
    }
  },
};
