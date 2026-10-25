import { expect, it, vi } from "vitest";
import type { AudioManager } from "./audio-manager";
import { createSoundEffects } from "./sound-effects";

it("drops effects before decode, plays each ready action once and ignores late decode after disposal", async () => {
  const play = vi.fn(),
    audio = { play } as unknown as AudioManager;
  let resolve!: (buffer: AudioBuffer) => void;
  const pending = new Promise<AudioBuffer>((done) => {
    resolve = done;
  });
  const effects = createSoundEffects(audio, () => pending);
  effects.cue("click");
  expect(play).not.toHaveBeenCalled();
  const buffer = {} as AudioBuffer;
  resolve(buffer);
  await pending;
  effects.cue("click");
  effects.cue("new-clue");
  expect(play.mock.calls).toEqual([
    [buffer, "sfx", { gain: 0.4 }],
    [buffer, "sfx", { gain: 0.65 }],
  ]);
  effects.dispose();
  effects.cue("pickup");
  expect(play).toHaveBeenCalledTimes(2);
  const late = createSoundEffects(audio, () => Promise.resolve(buffer));
  late.dispose();
  await Promise.resolve();
  late.cue("click");
  expect(play).toHaveBeenCalledTimes(2);
});
