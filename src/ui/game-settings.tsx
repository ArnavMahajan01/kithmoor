import { Button } from "./components/button";
import { KeySettings } from "./key-settings";
import { useState } from "preact/hooks";
import { PreferenceRange } from "./preference-controls";
import { PerformanceSettings } from "./performance-settings";
import { settings, type Settings } from "./settings";
import { useSimFeed } from "./sim-context";
export function GameSettings() {
  const feed = useSimFeed(),
    value = settings.value.value;
  const [sessionOnly, setSessionOnly] = useState(false);
  function update(patch: Partial<Settings>) {
    setSessionOnly(!settings.update(patch));
  }
  return (
    <>
      <PerformanceSettings />
      <label class="settings-toggle">
        <input
          type="checkbox"
          checked={value.tutorialHints}
          onChange={(event) => update({ tutorialHints: event.currentTarget.checked })}
        />
        Show control hints
      </label>
      <Button onClick={() => update({ seenHints: [] })}>Reset control hints</Button>
      <label class="settings-toggle">
        <input
          type="checkbox"
          checked={value.mildLanguage}
          onChange={(event) => {
            const mildLanguage = event.currentTarget.checked;
            update({ mildLanguage });
            feed?.setMildLanguage?.(mildLanguage);
          }}
        />
        Allow mild language
      </label>
      <p>Allows occasional mild swearing. Other content restrictions remain.</p>
      <PreferenceRange
        label="Text speed"
        value={value.textSpeed}
        min={5}
        max={120}
        unit="characters/s"
        onChange={(textSpeed) => update({ textSpeed })}
      />
      <PreferenceRange
        label="Bubble duration"
        value={value.bubbleDuration}
        min={2}
        max={30}
        unit="seconds minimum"
        onChange={(bubbleDuration) => update({ bubbleDuration })}
      />
      <label class="settings-field">
        Default game speed
        <select
          aria-label="Default game speed"
          value={value.gameSpeed}
          onChange={(event) => {
            const gameSpeed = Number(event.currentTarget.value);
            update({ gameSpeed });
            feed?.setSpeed(gameSpeed);
          }}
        >
          {[0.5, 1, 2, 4].map((speed) => (
            <option value={speed}>{speed}×</option>
          ))}
        </select>
      </label>
      <label class="settings-field">
        Mind Inspector access
        <select
          aria-label="Mind Inspector access"
          value={value.inspectorAccess}
          onChange={(event) => {
            const inspectorAccess = event.currentTarget.value;
            if (
              inspectorAccess === "always" ||
              inspectorAccess === "item" ||
              inspectorAccess === "off"
            )
              update({ inspectorAccess });
          }}
        >
          <option value="always">Always available</option>
          <option value="item">Requires a read-minds item</option>
          <option value="off">Off</option>
        </select>
      </label>
      <p>
        The read-minds item is not available yet. Choosing it keeps the inspector locked. Bubble
        text speed and reading time update while the village runs.
      </p>
      <KeySettings />
      {sessionOnly && (
        <p role="status">
          These preferences apply for this session. Browser storage is unavailable.
        </p>
      )}
    </>
  );
}
