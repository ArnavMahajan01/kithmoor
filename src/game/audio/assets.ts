/** Local derivatives of verified CC0 sources. Licences/originals remain in assets/third-party/audio. */
export const AUDIO_ASSETS = {
  "music-day": new URL("../../../assets/art/audio/music-day.ogg", import.meta.url).href,
  "music-night": new URL("../../../assets/art/audio/music-night.ogg", import.meta.url).href,
  river: new URL("../../../assets/art/audio/river.ogg", import.meta.url).href,
  birds: new URL("../../../assets/art/audio/birds.ogg", import.meta.url).href,
  crickets: new URL("../../../assets/art/audio/crickets.ogg", import.meta.url).href,
  tavern: new URL("../../../assets/art/audio/tavern.ogg", import.meta.url).href,
  "ui-click": new URL("../../../assets/art/audio/ui-click.ogg", import.meta.url).href,
  "panel-open": new URL("../../../assets/art/audio/panel-open.ogg", import.meta.url).href,
  "panel-close": new URL("../../../assets/art/audio/panel-close.ogg", import.meta.url).href,
  "new-clue": new URL("../../../assets/art/audio/new-clue.ogg", import.meta.url).href,
  pickup: new URL("../../../assets/art/audio/pickup.ogg", import.meta.url).href,
  "speech-blip": new URL("../../../assets/art/audio/speech-blip.ogg", import.meta.url).href,
} as const;
export type AudioClipId = keyof typeof AUDIO_ASSETS;

/** Typed lookup keeps playback controllers independent of filenames and remote sources. O(1). */
export function audioAssetUrl(id: AudioClipId): string {
  return AUDIO_ASSETS[id];
}

/** The common asset store uses prefixed keys so audio never collides with a model key. */
export function audioAssetKey(id: AudioClipId): string {
  return `audio:${id}`;
}
