import { expect, it, vi } from "vitest";
import { startingWorld } from "@bridge/starting-world";
import { buildRenderSnapshot } from "@bridge/render-snapshot";
import type { AudioManager } from "./audio-manager";
import type { AudioClipId } from "./assets";
import { createMusicAudio, musicForMinute } from "./music";

it("uses dawn/dusk boundaries and crossfades the same two loops without restarting on each snapshot", async () => {
  expect(musicForMinute(299)).toBe("music-night");
  expect(musicForMinute(300)).toBe("music-day");
  expect(musicForMinute(1079)).toBe("music-day");
  expect(musicForMinute(1080)).toBe("music-night");
  const gains: ReturnType<typeof vi.fn>[] = [],
    stops: ReturnType<typeof vi.fn>[] = [];
  const audio: AudioManager = {
    setVolumes: () => true,
    setMuted: () => {},
    resume: () => Promise.resolve(true),
    decode: () => Promise.resolve(null),
    stopAll: () => {},
    dispose: () => {},
    play: () => {
      const setGain = vi.fn(),
        stop = vi.fn();
      gains.push(setGain);
      stops.push(stop);
      return { ended: false, setGain, stop };
    },
  };
  const load = vi.fn<(id: AudioClipId) => Promise<AudioBuffer>>(() =>
      Promise.resolve({} as AudioBuffer),
    ),
    music = createMusicAudio(audio, load),
    world = startingWorld(1, null);
  const snapshot = (minute: number) =>
    buildRenderSnapshot({ ...world, time: { day: 1, minute } }, { speed: 1, paused: false });
  music.snapshot(snapshot(1079));
  await new Promise((resolve) => setTimeout(resolve, 0));
  music.snapshot(snapshot(1079));
  expect(load).toHaveBeenCalledOnce();
  expect(gains[0]).toHaveBeenCalledWith(0.7, 3);
  music.snapshot(snapshot(1080));
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(load.mock.calls.map((call) => call[0])).toEqual(["music-day", "music-night"]);
  expect(stops[0]).toHaveBeenCalledWith(3);
  expect(gains[1]).toHaveBeenCalledWith(0.7, 3);
  music.dispose();
  expect(stops[1]).toHaveBeenCalledWith();
});
