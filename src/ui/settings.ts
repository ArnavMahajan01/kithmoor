import { DEFAULT_KEY_BINDINGS, KeyBindingsSchema } from "@bridge/key-bindings";
import { BrainConfigurationSchema } from "@bridge/brain-configuration";
import { signal } from "@preact/signals";
import { z } from "zod";

export const TUTORIAL_HINTS = ["movement", "talk", "journal", "inspector", "speed"] as const;
export type TutorialHintId = (typeof TUTORIAL_HINTS)[number];

/** Browser preferences are separate from a saved investigation. No game truth belongs here. */
export const SettingsSchema = z.strictObject({
  version: z.literal(1).default(1),
  tutorialHints: z.boolean().default(true),
  seenHints: z
    .array(z.enum(TUTORIAL_HINTS))
    .refine((value) => new Set(value).size === value.length, "Hint IDs must be unique")
    .default([]),
  keyBindings: KeyBindingsSchema.default(DEFAULT_KEY_BINDINGS),
  provider: z.enum(["ollama", "cloud"]).default("ollama"),
  ollamaUrl: BrainConfigurationSchema.shape.ollamaUrl.default("http://localhost:11434"),
  ollamaModel: z.string().trim().min(1).max(200).default("qwen2.5:1.5b"),
  preset: z.enum(["low", "medium", "high"]).default("low"),
  textSpeed: z.number().min(5).max(120).default(30),
  bubbleDuration: z.number().min(2).max(30).default(6),
  gameSpeed: z.number().min(0.5).max(60).default(1),
  inspectorAccess: z.enum(["always", "item", "off"]).default("always"),
  musicVolume: z.number().min(0).max(1).default(0.5),
  sfxVolume: z.number().min(0).max(1).default(0.7),
  ambientVolume: z.number().min(0).max(1).default(0.5),
  muteUnfocused: z.boolean().default(true),
  textScale: z.number().min(0.9).max(1.4).default(1),
  reducedMotion: z.boolean().default(false),
  highContrastBubbles: z.boolean().default(false),
  readingSpacing: z.boolean().default(false),
  mildLanguage: z.boolean().default(false),
});
export type Settings = z.infer<typeof SettingsSchema>;
export const SETTINGS_KEY = "kithmoor-settings-v1";
export type SettingsStorage = Pick<Storage, "getItem" | "setItem">;
export function defaultSettings(): Settings {
  return SettingsSchema.parse({});
}
function browserStorage(): SettingsStorage | undefined {
  try {
    if (typeof window === "undefined") return undefined;
    return typeof localStorage === "undefined" ? undefined : localStorage;
  } catch {
    return undefined;
  }
}
/** O(settings size). Corruption, denied access and unavailable storage all use safe defaults. */
export function loadSettings(storage: SettingsStorage | undefined = browserStorage()): Settings {
  try {
    const raw = storage?.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings();
    const value: unknown = JSON.parse(raw);
    const parsed = SettingsSchema.safeParse(value);
    return parsed.success ? parsed.data : defaultSettings();
  } catch {
    return defaultSettings();
  }
}
/** O(settings size). Validate before writing; false means the preference remains session-only. */
export function saveSettings(
  value: unknown,
  storage: SettingsStorage | undefined = browserStorage(),
): boolean {
  const parsed = SettingsSchema.safeParse(value);
  if (!parsed.success || !storage) return false;
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(parsed.data));
    return true;
  } catch {
    return false;
  }
}
export function createSettingsStore(storage: SettingsStorage | undefined = browserStorage()) {
  const value = signal(loadSettings(storage));
  return {
    value,
    update(patch: Partial<Settings>): boolean {
      const parsed = SettingsSchema.safeParse({ ...value.peek(), ...patch });
      if (!parsed.success) return false;
      value.value = parsed.data;
      return saveSettings(parsed.data, storage);
    },
    reset(): boolean {
      value.value = defaultSettings();
      return saveSettings(value.peek(), storage);
    },
  };
}
export const settings = createSettingsStore();
