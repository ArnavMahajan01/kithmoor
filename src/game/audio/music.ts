import type { RenderSnapshot } from "@bridge/render-snapshot";
import type { AudioManager } from "./audio-manager";
import type { AudioClipId } from "./assets";
import { createLoopLayer } from "./loop-layer";

/** Music changes at dawn and dusk, using snapshot time rather than a separate wall clock. O(1). */
export function musicForMinute(minute: number): "music-day" | "music-night" {
  return minute >= 300 && minute < 1080 ? "music-day" : "music-night";
}
export function createMusicAudio(
  audio: AudioManager,
  load: (id: AudioClipId) => Promise<AudioBuffer | null>,
) {
  const layer = createLoopLayer(audio, "music", load);
  return {
    snapshot(snapshot: RenderSnapshot) {
      layer.set(musicForMinute(snapshot.time.minute), 0.7, 3);
    },
    dispose() {
      layer.dispose();
    },
  };
}
