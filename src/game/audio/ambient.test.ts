import { expect, it, vi } from "vitest";
import { RIVER, WELL, SQUARE, TAVERN, FOREST_EDGE } from "@content/locations";
import type { AudioManager, AudioVoice } from "./audio-manager";
import { ambientLevels } from "./ambient";
import { createLoopLayer } from "./loop-layer";
import { createAudioLibrary } from "./audio-library";

it("raises water near the river, separates indoor chatter, and swaps day birds for night crickets", () => {
  expect(ambientLevels(RIVER, 720).river).toBeGreaterThan(ambientLevels(WELL, 720).river);
  expect(ambientLevels(WELL, 720).river).toBeGreaterThan(ambientLevels(SQUARE, 720).river);
  expect(ambientLevels(SQUARE, 720)).toMatchObject({ birds: 0.35, crickets: 0, tavern: 0 });
  expect(ambientLevels(FOREST_EDGE, 1080)).toMatchObject({ birds: 0, crickets: 0.28 });
  expect(ambientLevels(TAVERN, 720)).toMatchObject({ birds: 0, crickets: 0, tavern: 0.16 });
});

function mixer() {
  const voices: (AudioVoice & {
    setGain: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  })[] = [];
  const audio: AudioManager = {
    setVolumes: () => true,
    setMuted: () => {},
    resume: () => Promise.resolve(true),
    decode: () => Promise.resolve({} as AudioBuffer),
    stopAll: () => {},
    dispose: () => {},
    play: () => {
      let ended = false;
      const voice = {
        get ended() {
          return ended;
        },
        setGain: vi.fn(),
        stop: vi.fn((seconds = 0) => {
          if (seconds === 0) ended = true;
        }),
      };
      voices.push(voice);
      return voice;
    },
  };
  return { audio, voices };
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
it("crossfades loops once, updates levels without restarting, and stops all voices on dispose", async () => {
  const { audio, voices } = mixer(),
    load = vi.fn(() => Promise.resolve({} as AudioBuffer));
  const layer = createLoopLayer(audio, "ambient", load);
  layer.set("birds", 0.35);
  await settle();
  layer.set("birds", 0.35);
  layer.set("birds", 0.2);
  expect(load).toHaveBeenCalledOnce();
  expect(voices).toHaveLength(1);
  expect(voices[0]?.setGain).toHaveBeenLastCalledWith(0.2, 2);
  layer.set("crickets", 0.28);
  await settle();
  expect(voices[0]?.stop).toHaveBeenCalledWith(2);
  expect(voices[1]?.setGain).toHaveBeenCalledWith(0.28, 2);
  layer.dispose();
  expect(voices.every((voice) => voice.stop.mock.calls.some((call) => call.length === 0))).toBe(
    true,
  );
});

it("ignores an obsolete decode and cannot revive sound after exit", async () => {
  const { audio, voices } = mixer();
  let resolve!: (buffer: AudioBuffer | null) => void;
  const layer = createLoopLayer(
    audio,
    "ambient",
    () =>
      new Promise((r) => {
        resolve = r;
      }),
  );
  layer.set("birds", 0.35);
  layer.set(null, 0);
  resolve({} as AudioBuffer);
  await settle();
  expect(voices).toHaveLength(0);
  layer.set("crickets", 0.28);
  layer.dispose();
  resolve({} as AudioBuffer);
  await settle();
  expect(voices).toHaveLength(0);
});

it("decodes a clip once per session and ignores a pending result after disposal", async () => {
  const { audio } = mixer();
  let finish!: (buffer: AudioBuffer | null) => void;
  const decode = vi.spyOn(audio, "decode").mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const library = createAudioLibrary(audio, () => new ArrayBuffer(4));
  const a = library.load("river"),
    b = library.load("river");
  expect(a).toBe(b);
  await settle();
  expect(decode).toHaveBeenCalledOnce();
  library.dispose();
  finish({} as AudioBuffer);
  expect(await a).toBeNull();
  expect(await library.load("river")).toBeNull();
});

it("does not stop the reselected current loop when an abandoned decode fails", async () => {
  const { audio, voices } = mixer();
  let reject!: (error: Error) => void;
  const layer = createLoopLayer(audio, "ambient", (id) =>
    id === "birds"
      ? Promise.resolve({} as AudioBuffer)
      : new Promise((_resolve, fail) => {
          reject = fail;
        }),
  );
  layer.set("birds", 0.35);
  await settle();
  layer.set("crickets", 0.28);
  layer.set("birds", 0.35);
  reject(Error("Abandoned request"));
  await settle();
  expect(voices[0]?.stop).not.toHaveBeenCalled();
  layer.dispose();
});
