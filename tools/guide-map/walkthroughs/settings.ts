import { DEFAULT_KEY_BINDINGS, remapKey } from "@bridge/key-bindings";
import { PERFORMANCE_PROFILES } from "@bridge/performance-preset";
import { graphicsForPreferences } from "@game/graphics-settings";
import { createSettingsStore, loadSettings, SETTINGS_KEY } from "@ui/settings";
import type { Walkthroughs } from "./types";
export const SETTINGS: Walkthroughs = {
  "26-settings/00-overview.md": {
    intro: "Validate preferences without making them part of the village's history.",
    run() {
      const data = new Map<string, string>();
      const storage = {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => {
          data.set(key, value);
        },
      };
      const store = createSettingsStore(storage);
      const defaults = JSON.stringify(store.value.peek());
      const persisted = store.update({ textScale: 1.3 });
      const reloaded = loadSettings(storage);
      data.set(SETTINGS_KEY, "{bad json");
      const recovered = loadSettings(storage);
      const denied = loadSettings({
        getItem: () => {
          throw Error("denied");
        },
        setItem: () => {},
      });
      return [
        {
          title: "Start with defaults",
          text: "An empty preferences key produces validated defaults.",
          code: ["src/ui/settings.ts#createSettingsStore"],
          show: defaults,
        },
        {
          title: "A committed preference",
          text: "The complete updated preference object is checked before storage.",
          code: ["src/ui/settings.ts#saveSettings"],
          show: JSON.stringify({ persisted, reloaded }),
        },
        {
          title: "One preset, two runtime boundaries",
          text: "The same preset name selects worker thinking costs and renderer quality. Heavy graphics resources read it at village entry.",
          code: ["src/game/graphics-settings.ts#graphicsForPreferences"],
          show: JSON.stringify({
            worker: PERFORMANCE_PROFILES.low,
            renderer: graphicsForPreferences("low"),
          }),
        },
        {
          title: "Reject a conflicting key",
          text: "W already moves the player. The invalid Journal remap leaves the previous map intact, while Y is available.",
          code: ["src/bridge/key-bindings.ts#remapKey"],
          show: JSON.stringify({
            conflict: remapKey(DEFAULT_KEY_BINDINGS, "journal", "KeyW"),
            valid: remapKey(DEFAULT_KEY_BINDINGS, "journal", "KeyY"),
          }),
        },
        {
          title: "Corrupt data",
          text: "Broken JSON falls back without replacing the broken stored text.",
          code: ["src/ui/settings.ts#loadSettings"],
          show: JSON.stringify({ recovered, raw: data.get(SETTINGS_KEY) }),
        },
        {
          title: "Denied storage",
          text: "A browser storage exception also gives usable defaults.",
          show: JSON.stringify(denied),
        },
      ];
    },
    questions: [
      {
        q: "Where do these preferences live?",
        options: ["Browser settings storage", "The mystery seed", "NPC memories"],
        answer: 0,
        why: "They describe the player's interface and runtime choices, not the investigation.",
      },
      {
        q: "What does a failed browser write do?",
        options: [
          "Discard the current village",
          "Keep validated session preferences",
          "Accept invalid settings",
        ],
        answer: 1,
        why: "Storage failure must not stop play or bypass validation.",
      },
    ],
  },
};
