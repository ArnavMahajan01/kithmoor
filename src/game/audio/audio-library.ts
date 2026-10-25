import type { Logger } from "@shared/logger";
import type { AudioManager } from "./audio-manager";
import type { AudioClipId } from "./assets";

/** Decode once per world session, preserving raw asset-store bytes. Late results after disposal are ignored. */
export function createAudioLibrary(
  audio: AudioManager,
  bytes: (id: AudioClipId) => ArrayBuffer,
  logger?: Logger,
) {
  const cache = new Map<AudioClipId, Promise<AudioBuffer | null>>();
  let disposed = false;
  return {
    load(this: void, id: AudioClipId): Promise<AudioBuffer | null> {
      if (disposed) return Promise.resolve(null);
      const known = cache.get(id);
      if (known) return known;
      const pending = Promise.resolve()
        .then(() => (disposed ? null : audio.decode(bytes(id))))
        .then((buffer) => (disposed ? null : buffer))
        .catch(() => {
          logger?.warn(`Audio clip unavailable: ${id}`);
          return null;
        });
      cache.set(id, pending);
      return pending;
    },
    dispose() {
      disposed = true;
      cache.clear();
    },
  };
}
