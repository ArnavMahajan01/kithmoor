import {
  AudioPreferencesSchema,
  DEFAULT_AUDIO_PREFERENCES,
  type AudioPreferences,
} from "@bridge/audio-preferences";
import type { Logger } from "@shared/logger";

export type AudioBus = "music" | "sfx" | "ambient";
export interface AudioVoice {
  readonly ended: boolean;
  setGain(this: void, value: number, seconds?: number): void;
  stop(this: void, fadeSeconds?: number): void;
}
export interface AudioManager {
  setVolumes(value: AudioPreferences): boolean;
  setMuted(muted: boolean): void;
  resume(): Promise<boolean>;
  decode(bytes: ArrayBuffer): Promise<AudioBuffer | null>;
  play(
    buffer: AudioBuffer,
    bus: AudioBus,
    options?: { loop?: boolean; gain?: number; rate?: number },
  ): AudioVoice | null;
  stopAll(): void;
  dispose(): void;
}

/** One lazily created Web Audio context with independent music/SFX/ambient gains. No assets or sim rules. */
export function createAudioManager(
  options: {
    preferences?: AudioPreferences;
    createContext?: () => AudioContext;
    logger?: Logger;
  } = {},
): AudioManager {
  let preferences = AudioPreferencesSchema.parse(options.preferences ?? DEFAULT_AUDIO_PREFERENCES);
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let buses: Record<AudioBus, GainNode> | null = null;
  let disposed = false,
    muted = false;
  const voices = new Set<AudioVoice>();
  let resuming: Promise<boolean> | null = null;
  const volume = (bus: AudioBus) => preferences[`${bus}Volume`];
  function ramp(param: AudioParam, target: number, seconds: number): void {
    if (!context) return;
    const now = context.currentTime;
    if (typeof param.cancelAndHoldAtTime === "function") param.cancelAndHoldAtTime(now);
    else {
      const value = param.value;
      param.cancelScheduledValues(now);
      param.setValueAtTime(value, now);
    }
    if (seconds > 0) param.linearRampToValueAtTime(target, now + seconds);
    else param.setValueAtTime(target, now);
  }
  function ensureContext(): AudioContext | null {
    if (disposed) return null;
    if (context) return context;
    try {
      context =
        options.createContext?.() ??
        (typeof AudioContext !== "undefined" ? new AudioContext() : null);
      if (!context) return null;
      master = context.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(context.destination);
      buses = {
        music: context.createGain(),
        sfx: context.createGain(),
        ambient: context.createGain(),
      };
      for (const bus of ["music", "sfx", "ambient"] as const) {
        buses[bus].gain.value = volume(bus);
        buses[bus].connect(master);
      }
      return context;
    } catch (error) {
      options.logger?.warn(
        `Audio unavailable: ${error instanceof Error ? error.message : "context creation failed"}`,
      );
      return null;
    }
  }
  const manager: AudioManager = {
    setVolumes(value) {
      const parsed = AudioPreferencesSchema.safeParse(value);
      if (!parsed.success || disposed) return false;
      const previous = preferences;
      preferences = parsed.data;
      if (buses)
        for (const bus of ["music", "sfx", "ambient"] as const)
          if (previous[`${bus}Volume`] !== volume(bus)) ramp(buses[bus].gain, volume(bus), 0.04);
      return true;
    },
    setMuted(value) {
      muted = value;
      if (master) ramp(master.gain, muted ? 0 : 1, 0.04);
    },
    async resume() {
      const ctx = ensureContext();
      if (!ctx) return false;
      if (ctx.state === "running") return true;
      resuming ??= ctx
        .resume()
        .then(() => !disposed && ctx.state === "running")
        .catch(() => false)
        .finally(() => {
          resuming = null;
        });
      return resuming;
    },
    async decode(bytes) {
      const ctx = ensureContext();
      if (!ctx) return null;
      try {
        const buffer = await ctx.decodeAudioData(bytes.slice(0));
        return disposed ? null : buffer;
      } catch {
        options.logger?.warn("An audio asset could not be decoded.");
        return null;
      }
    },
    play(buffer, bus, { loop = false, gain = 1, rate = 1 } = {}) {
      const ctx = ensureContext();
      if (
        !ctx ||
        !buses ||
        (!loop && ctx.state !== "running") ||
        !Number.isFinite(gain) ||
        gain < 0 ||
        gain > 1 ||
        !Number.isFinite(rate) ||
        rate < 0.25 ||
        rate > 4
      )
        return null;
      // Short one-shots before the first gesture are dropped; loops can wait suspended for unlock.
      if (voices.size >= 64) voices.values().next().value?.stop();
      const source = ctx.createBufferSource(),
        node = ctx.createGain();
      source.buffer = buffer;
      source.loop = loop;
      source.playbackRate.value = rate;
      node.gain.value = gain;
      source.connect(node);
      node.connect(buses[bus]);
      let ended = false;
      const cleanup = () => {
        if (ended) return;
        ended = true;
        source.onended = null;
        source.disconnect();
        node.disconnect();
        voices.delete(voice);
      };
      const voice: AudioVoice = {
        get ended() {
          return ended;
        },
        setGain(value, seconds = 0) {
          if (
            !ended &&
            Number.isFinite(value) &&
            value >= 0 &&
            value <= 1 &&
            Number.isFinite(seconds) &&
            seconds >= 0
          )
            ramp(node.gain, value, seconds);
        },
        stop(seconds = 0) {
          if (ended) return;
          const fade = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
          if (fade > 0) ramp(node.gain, 0, fade);
          try {
            source.stop(ctx.currentTime + fade);
          } catch {
            cleanup();
          }
          if (fade === 0) cleanup();
        },
      };
      source.onended = cleanup;
      voices.add(voice);
      try {
        source.start();
      } catch {
        cleanup();
        return null;
      }
      return voice;
    },
    stopAll() {
      for (const voice of [...voices]) voice.stop();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      manager.stopAll();
      if (buses) for (const node of Object.values(buses)) node.disconnect();
      master?.disconnect();
      if (context && context.state !== "closed") void context.close().catch(() => {});
      buses = null;
      master = null;
    },
  };
  return manager;
}
