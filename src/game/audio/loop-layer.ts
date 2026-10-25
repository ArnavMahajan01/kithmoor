import type { AudioBus, AudioManager, AudioVoice } from "./audio-manager";
import type { AudioClipId } from "./assets";

/** Crossfade one loop layer; request generations prevent a slow decode reviving an abandoned location. */
export function createLoopLayer(
  audio: AudioManager,
  bus: AudioBus,
  load: (id: AudioClipId) => Promise<AudioBuffer | null>,
) {
  let desired: { id: AudioClipId; gain: number; seconds: number } | null = null;
  let current: { id: AudioClipId; gain: number; voice: AudioVoice } | null = null;
  let generation = 0,
    disposed = false;
  const voices = new Set<AudioVoice>();
  return {
    set(id: AudioClipId | null, gain: number, seconds = 2): void {
      if (disposed) return;
      for (const voice of voices) if (voice.ended) voices.delete(voice);
      if (id === null || gain <= 0) {
        generation++;
        desired = null;
        current?.voice.stop(seconds);
        current = null;
        return;
      }
      const previous = desired;
      desired = { id, gain, seconds };
      if (current?.id === id) {
        if (current.gain !== gain) current.voice.setGain(gain, seconds);
        current.gain = gain;
        return;
      }
      if (previous?.id === id) return; // still decoding; use the latest desired gain when it arrives
      const mine = ++generation;
      void load(id)
        .then((buffer) => {
          if (disposed || mine !== generation || desired?.id !== id) return;
          const next = buffer ? audio.play(buffer, bus, { loop: true, gain: 0 }) : null;
          current?.voice.stop(desired.seconds);
          current = null;
          if (!next) return;
          voices.add(next);
          next.setGain(desired.gain, desired.seconds);
          current = { id, gain: desired.gain, voice: next };
        })
        .catch(() => {
          if (mine === generation && !disposed && desired?.id === id) {
            current?.voice.stop(seconds);
            current = null;
          }
        });
    },
    dispose() {
      disposed = true;
      generation++;
      desired = null;
      current = null;
      for (const voice of voices) voice.stop();
      voices.clear();
    },
  };
}
