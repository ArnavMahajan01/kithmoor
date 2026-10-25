import { expect, it, vi } from "vitest";
import { STARTER_NPCS } from "@content/npcs";
import type { AudioManager } from "./audio-manager";
import type { BubbleView } from "../bubbles/bubble-queue";
import { createSpeechBlips } from "./speech-blips";

it("pitches actual revealed text by profile, caps the rate, and stays quiet for repeats/hidden/completed text", async () => {
  const play = vi.fn<AudioManager["play"]>(() => null),
    audio = { play } as unknown as AudioManager,
    buffer = {} as AudioBuffer;
  let time = 0;
  const speech = createSpeechBlips(
    audio,
    () => Promise.resolve(buffer),
    STARTER_NPCS,
    () => time,
  );
  await Promise.resolve();
  const view = (text: string, line = 1): BubbleView => ({
    kind: "speech",
    line,
    page: 1,
    pages: 1,
    lines: [text],
  });
  for (const npc of STARTER_NPCS) speech.update(npc.id, view("H"), true);
  expect(play.mock.calls.map((call) => call[2])).toEqual(
    STARTER_NPCS.map((npc) => ({ gain: 0.15, rate: npc.voicePitch })),
  );
  expect(new Set(STARTER_NPCS.map((npc) => npc.voicePitch)).size).toBe(3);
  const id = STARTER_NPCS[0]!.id;
  time = 20;
  speech.update(id, view("He"), true);
  expect(play).toHaveBeenCalledTimes(3);
  time = 130;
  speech.update(id, view("Hell"), true);
  expect(play).toHaveBeenCalledTimes(4);
  time = 300;
  speech.update(id, view("Hell"), true);
  speech.update(id, view("Hell "), true);
  expect(play).toHaveBeenCalledTimes(4);
  speech.update(id, view("Hello"), false);
  speech.update(id, view("Hello"), true);
  expect(play).toHaveBeenCalledTimes(4);
  speech.update(id, view("Hello", 2), true);
  expect(play).toHaveBeenCalledTimes(5);
  speech.update(id, null, true);
  time = 310;
  speech.update(id, view("Hi", 3), true);
  expect(play).toHaveBeenCalledTimes(5);
  speech.reset();
  time = 500;
  speech.update(id, view("Hi"), true);
  expect(play).toHaveBeenCalledTimes(6);
  speech.dispose();
  speech.update(id, view("Hey"), true);
  expect(play).toHaveBeenCalledTimes(6);
});
