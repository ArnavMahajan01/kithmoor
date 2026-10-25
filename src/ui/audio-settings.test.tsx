// @vitest-environment happy-dom
import { afterEach, expect, it } from "vitest";
import { AudioSettings } from "./audio-settings";
import { defaultSettings, settings } from "./settings";
import { mountUi } from "./mount";
import { mount, type Mounted } from "./test-utils";
let mounted: Mounted | undefined;
afterEach(() => {
  mounted?.unmount();
  settings.value.value = defaultSettings();
  localStorage.clear();
});

it("stores independent volumes and streams initial/live preferences through the UI port", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const overlay = mountUi(host),
    observed: number[] = [];
  const stop = overlay.onAudioPreferences!((value) => observed.push(value.musicVolume));
  mounted = await mount(<AudioSettings />);
  const music = mounted.container.querySelector<HTMLInputElement>('[aria-label="Music volume"]')!;
  await mounted.act(() => {
    music.value = "25";
    music.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect(settings.value.peek()).toMatchObject({
    musicVolume: 0.25,
    sfxVolume: 0.7,
    ambientVolume: 0.5,
  });
  expect(observed).toEqual([0.5, 0.25]);
  expect(localStorage.getItem("kithmoor-settings-v1")).toContain('"musicVolume":0.25');
  const mute = mounted.container.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
  expect(mute.checked).toBe(true);
  await mounted.act(() => mute.click());
  expect(settings.value.peek().muteUnfocused).toBe(false);
  expect(localStorage.getItem("kithmoor-settings-v1")).toContain('"muteUnfocused":false');
  stop();
  overlay.dispose();
  host.remove();
  settings.update({ musicVolume: 0.4 });
  expect(observed).toEqual([0.5, 0.25, 0.25]);
});
