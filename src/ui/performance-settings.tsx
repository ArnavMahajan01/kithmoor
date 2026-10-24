import { useState } from "preact/hooks";
import type { PerformancePreset } from "@bridge/performance-preset";
import { settings } from "./settings";
import { useSimFeed } from "./sim-context";
export function PerformanceSettings() {
  const feed = useSimFeed();
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState<string | null>(null);
  async function choose(preset: PerformancePreset) {
    setBusy(true);
    try {
      await feed?.configurePerformance?.(preset);
      const persisted = settings.update({ preset });
      setMessage(
        persisted
          ? "Preset saved."
          : "Preset applies for this session. Browser storage is unavailable.",
      );
    } catch {
      setMessage("The preset could not be applied. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <label class="settings-field">
        Performance
        <select
          aria-label="Performance preset"
          disabled={busy}
          value={settings.value.value.preset}
          onChange={(event) => {
            const value = event.currentTarget.value;
            if (value === "low" || value === "medium" || value === "high") void choose(value);
          }}
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>
      <p>
        Low leaves more room for a local model: fewer memories, longer pauses between decisions and
        shorter villager conversations. Suggested replies are off.
      </p>
      <p>Mind settings apply now. Rendering quality applies the next time you enter the village.</p>
      {message && <p role="status">{message}</p>}
    </>
  );
}
