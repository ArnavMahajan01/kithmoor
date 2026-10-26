import { expect, it } from "vitest";
import { DEFAULT_KEY_BINDINGS } from "@bridge/key-bindings";
import { controlHintText, nextControlHint } from "./control-hint-text";
import { createSettingsStore } from "./settings";
it("requires a matching context and remembers shown hints in checked settings across sessions", () => {
  const data = new Map<string, string>(),
    disk = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
    };
  const first = createSettingsStore(disk),
    context = { movement: true, talk: false, journal: false, inspector: false, speed: false };
  expect(nextControlHint(first.value.peek().seenHints, context)).toBe("movement");
  first.update({ seenHints: ["movement"] });
  const again = createSettingsStore(disk);
  expect(nextControlHint(again.value.peek().seenHints, context)).toBeNull();
  expect(nextControlHint(again.value.peek().seenHints, { ...context, talk: true })).toBe("talk");
  expect(again.update({ seenHints: ["movement", "movement"] })).toBe(false);
  expect(controlHintText("talk", { ...DEFAULT_KEY_BINDINGS, talk: "KeyY" }).text).toContain("Y");
});
