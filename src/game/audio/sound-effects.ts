import type { AudioCue } from "@bridge/audio-cue";
import type { AudioManager } from "./audio-manager";
import type { AudioClipId } from "./assets";

export const EFFECT_CLIPS = [
  "ui-click",
  "panel-open",
  "panel-close",
  "new-clue",
  "pickup",
] as const;
const clips: Record<AudioCue, (typeof EFFECT_CLIPS)[number]> = {
  click: "ui-click",
  "panel-open": "panel-open",
  "panel-close": "panel-close",
  "new-clue": "new-clue",
  pickup: "pickup",
};
/** Predecode effects once. Events before readiness/unlock are dropped, never queued for later. */
export function createSoundEffects(
  audio: AudioManager,
  load: (id: AudioClipId) => Promise<AudioBuffer | null>,
) {
  const ready = new Map<AudioClipId, AudioBuffer>();
  let disposed = false;
  for (const id of EFFECT_CLIPS)
    void load(id)
      .then((buffer) => {
        if (!disposed && buffer) ready.set(id, buffer);
      })
      .catch(() => {});
  return {
    cue(cue: AudioCue) {
      const buffer = ready.get(clips[cue]);
      if (!disposed && buffer) audio.play(buffer, "sfx", { gain: cue === "new-clue" ? 0.65 : 0.4 });
    },
    dispose() {
      disposed = true;
      ready.clear();
    },
  };
}
