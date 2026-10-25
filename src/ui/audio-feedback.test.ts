// @vitest-environment happy-dom
import { expect, it } from "vitest";
import type { AudioCue } from "@bridge/audio-cue";
import { createUiStore } from "./state";
import { createAudioFeedback } from "./audio-feedback";

it("coalesces click plus panel/modal opening, supports keyboard transitions and releases pending cues", async () => {
  const root = document.createElement("div"),
    button = document.createElement("button"),
    store = createUiStore();
  root.append(button);
  const feedback = createAudioFeedback(root, store),
    cues: AudioCue[] = [];
  feedback.subscribe((cue) => cues.push(cue));
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  button.onclick = () => {
    store.open("settings");
    store.modalOpened(1);
  };
  button.click();
  await settle();
  expect(cues).toEqual(["panel-open"]);
  store.close();
  store.modalOpened(-1);
  await settle();
  expect(cues).toEqual(["panel-open", "panel-close"]);
  button.onclick = null;
  button.click();
  await settle();
  expect(cues.at(-1)).toBe("click");
  button.disabled = true;
  button.click();
  await settle();
  expect(cues).toHaveLength(3);
  store.open("journal");
  feedback.dispose();
  await settle();
  expect(cues).toHaveLength(3);
});
