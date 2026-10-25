import { z } from "zod";

/** Browser mix settings, separate from simulation saves. */
export const AudioPreferencesSchema = z.strictObject({
  musicVolume: z.number().min(0).max(1),
  sfxVolume: z.number().min(0).max(1),
  ambientVolume: z.number().min(0).max(1),
  muteUnfocused: z.boolean().optional(),
});
export type AudioPreferences = z.infer<typeof AudioPreferencesSchema>;
export const DEFAULT_AUDIO_PREFERENCES: AudioPreferences = {
  musicVolume: 0.5,
  sfxVolume: 0.7,
  ambientVolume: 0.5,
  muteUnfocused: true,
};
