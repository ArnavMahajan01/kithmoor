import { musicForMinute } from "@game/audio/music";
import { ambientLevels } from "@game/audio/ambient";
import { RIVER, WELL, TAVERN } from "@content/locations";
import { audioAssetUrl } from "@game/audio/assets";
import { AudioPreferencesSchema, DEFAULT_AUDIO_PREFERENCES } from "@bridge/audio-preferences";
import { createAudioManager } from "@game/audio/audio-manager";
import { createSettingsStore } from "@ui/settings";
import type { Walkthroughs } from "./types";
export const AUDIO: Walkthroughs = {
  "29-audio/00-overview.md": {
    intro: "Separate mix preferences from both investigation truth and browser sound resources.",
    async run() {
      const data = new Map<string, string>();
      const store = createSettingsStore({
        getItem: (key) => data.get(key) ?? null,
        setItem: (key, value) => {
          data.set(key, value);
        },
      });
      const saved = store.update({ musicVolume: 0.2 });
      const value = store.value.peek();
      const volumes = AudioPreferencesSchema.parse({
        musicVolume: value.musicVolume,
        sfxVolume: value.sfxVolume,
        ambientVolume: value.ambientVolume,
      });
      const manager = createAudioManager({
        createContext: () => {
          throw Error("Walkthrough deliberately has no audio backend");
        },
      });
      const applied = manager.setVolumes(volumes);
      const rejected = manager.setVolumes({ ...volumes, musicVolume: 2 });
      const resumed = await manager.resume();
      manager.dispose();
      return [
        {
          title: "Music crosses dusk",
          text: "The same two music loops follow village time. At18:00 the old track fades out as the new track rises over three seconds, independently of ambience.",
          code: ["src/game/audio/music.ts#musicForMinute"],
          show: JSON.stringify({ before: musicForMinute(1079), dusk: musicForMinute(1080) }),
        },
        {
          title: "The river grows closer",
          text: "Named zones choose gain targets before the saved ambience volume. Birds yield to crickets at dusk, and the tavern has its own room bed.",
          code: ["src/game/audio/ambient.ts#ambientLevels"],
          show: JSON.stringify({
            near: ambientLevels(WELL, 720),
            river: ambientLevels(RIVER, 720),
            dusk: ambientLevels(RIVER, 1080),
            tavern: ambientLevels(TAVERN, 720),
          }),
        },
        {
          title: "A local licensed clip",
          text: "The river lookup resolves a bundled derivative. Originals, licence evidence and editing notes remain in the asset library, with no live audio server.",
          code: ["src/game/audio/assets.ts#audioAssetUrl"],
          show: audioAssetUrl("river"),
        },
        {
          title: "Three independent preferences",
          text: "Music, effects and ambience have checked levels, separate from the saved village.",
          code: ["src/game/audio/audio-manager.ts#createAudioManager"],
          show: JSON.stringify(DEFAULT_AUDIO_PREFERENCES),
        },
        {
          title: "Store one changed level",
          text: "This temporary storage records music at20%; effects and ambience keep their own values.",
          code: ["src/ui/settings.ts#createSettingsStore"],
          show: JSON.stringify({ saved, volumes }),
        },
        {
          title: "Forward through the audio port",
          text: "The live game subscribes to UI preferences. The manager accepts these checked values without allocating a context yet.",
          code: ["src/game/audio/audio-manager.ts#createAudioManager"],
          show: JSON.stringify({ applied }),
        },
        {
          title: "Reject an invalid level",
          text: "A level of2 is outside the accepted range and leaves the previous settings intact.",
          code: ["src/game/audio/audio-manager.ts#createAudioManager"],
          show: JSON.stringify({ acceptedInvalid: rejected }),
        },
        {
          title: "An unavailable device does not stop play",
          text: "This walkthrough intentionally provides no audio backend. Resume returns false, and disposal is safe. Browser sound is exercised in the game, after a gesture.",
          code: ["src/game/audio/audio-manager.ts#createAudioManager"],
          show: JSON.stringify({ resumed }),
        },
      ];
    },
    questions: [
      {
        q: "Where do music volume changes belong?",
        options: ["Browser preferences and the mixer", "The NPC knowledge map", "The mystery seed"],
        answer: 0,
        why: "Changing the mix does not change the investigation.",
      },
      {
        q: "What happens to early click effects before audio unlock?",
        options: [
          "They are saved and all played later",
          "They are dropped",
          "They pause the worker",
        ],
        answer: 1,
        why: "Dropping early one-shots avoids a burst after the first gesture.",
      },
    ],
  },
};
