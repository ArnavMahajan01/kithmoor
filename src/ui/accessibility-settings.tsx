import { useState } from "preact/hooks";
import { PreferenceRange, PreferenceToggle } from "./preference-controls";
import { settings, type Settings } from "./settings";
export function AccessibilitySettings() {
  const value = settings.value.value;
  const [sessionOnly, setSessionOnly] = useState(false);
  function update(patch: Partial<Settings>) {
    setSessionOnly(!settings.update(patch));
  }
  return (
    <>
      <PreferenceRange
        label="Text scale"
        min={90}
        max={140}
        value={Math.round(value.textScale * 100)}
        unit="%"
        onChange={(percent) => update({ textScale: percent / 100 })}
      />
      <PreferenceToggle
        label="Reduced motion"
        checked={value.reducedMotion}
        onChange={(reducedMotion) => update({ reducedMotion })}
      />
      <PreferenceToggle
        label="High-contrast bubbles"
        checked={value.highContrastBubbles}
        onChange={(highContrastBubbles) => update({ highContrastBubbles })}
      />
      <PreferenceToggle
        label="Extra reading spacing"
        checked={value.readingSpacing}
        onChange={(readingSpacing) => update({ readingSpacing })}
      />
      <p>
        Reading spacing adds room between letters, words and lines. Reduced motion also follows your
        system preference.
      </p>
      {sessionOnly && (
        <p role="status">
          These preferences apply for this session. Browser storage is unavailable.
        </p>
      )}
    </>
  );
}
