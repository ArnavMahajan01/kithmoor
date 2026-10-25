import { describe, expect, it } from "vitest";
import {
  createSettingsStore,
  defaultSettings,
  loadSettings,
  saveSettings,
  SETTINGS_KEY,
} from "./settings";
function storage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}
describe("browser preferences", () => {
  it("round trips settings separately from the world", () => {
    const disk = storage(),
      first = createSettingsStore(disk);
    expect(first.update({ textScale: 1.4, preset: "high", mildLanguage: true })).toBe(true);
    expect(createSettingsStore(disk).value.peek()).toMatchObject({
      textScale: 1.4,
      preset: "high",
      mildLanguage: true,
    });
  });
  it("uses defaults for corrupt, out-of-range and future settings without overwriting them", () => {
    const disk = storage();
    for (const raw of [
      "{broken",
      JSON.stringify({ textScale: 8 }),
      JSON.stringify({ version: 99 }),
    ]) {
      disk.data.set(SETTINGS_KEY, raw);
      expect(loadSettings(disk)).toEqual(defaultSettings());
      expect(disk.getItem(SETTINGS_KEY)).toBe(raw);
    }
  });
  it("keeps preferences in memory if storage throws, and rejects invalid updates", () => {
    const disk = {
      getItem: () => {
        throw Error("denied");
      },
      setItem: () => {
        throw Error("quota");
      },
    };
    const store = createSettingsStore(disk);
    expect(store.update({ textScale: 1.2 })).toBe(false);
    expect(store.value.peek().textScale).toBe(1.2);
    expect(store.update({ textScale: 20 })).toBe(false);
    expect(store.value.peek().textScale).toBe(1.2);
    expect(saveSettings({ version: 99 }, disk)).toBe(false);
  });
});
