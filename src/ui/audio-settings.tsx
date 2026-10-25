import { useState } from "preact/hooks";
import { PreferenceToggle, PreferenceRange } from "./preference-controls";
import { settings, type Settings } from "./settings";

export function AudioSettings() {
  const value = settings.value.value;
  const [sessionOnly, setSessionOnly] = useState(false);
  function update(patch: Partial<Settings>) {
    setSessionOnly(!settings.update(patch));
  }
  return (
    <>
      <PreferenceRange
        label="Music volume"
        value={Math.round(value.musicVolume * 100)}
        min={0}
        max={100}
        unit="%"
        onChange={(v) => update({ musicVolume: v / 100 })}
      />
      <PreferenceRange
        label="Sound effects volume"
        value={Math.round(value.sfxVolume * 100)}
        min={0}
        max={100}
        unit="%"
        onChange={(v) => update({ sfxVolume: v / 100 })}
      />
      <PreferenceRange
        label="Ambience volume"
        value={Math.round(value.ambientVolume * 100)}
        min={0}
        max={100}
        unit="%"
        onChange={(v) => update({ ambientVolume: v / 100 })}
      />
      <PreferenceToggle
        label="Mute when unfocused"
        checked={value.muteUnfocused}
        onChange={(checked) => update({ muteUnfocused: checked })}
      />
      {sessionOnly && (
        <p role="status">
          These preferences apply for this session. Browser storage is unavailable.
        </p>
      )}
    </>
  );
}
