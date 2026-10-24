import { useLayoutEffect, useState } from "preact/hooks";
import {
  CONTROL_LABELS,
  DEFAULT_KEY_BINDINGS,
  eventCode,
  keyLabel,
  remapKey,
  type Control,
} from "@bridge/key-bindings";
import { Button } from "./components/button";
import { settings } from "./settings";
export function KeySettings() {
  const [waiting, setWaiting] = useState<Control | null>(null),
    [message, setMessage] = useState<string | null>(null);
  useLayoutEffect(() => {
    if (!waiting) return;
    const capture = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.key === "Escape") {
        setWaiting(null);
        return;
      }
      const result = remapKey(settings.value.peek().keyBindings, waiting, eventCode(event));
      if (!result.ok) {
        setMessage(result.error);
        return;
      }
      const saved = settings.update({ keyBindings: result.value });
      setMessage(
        saved
          ? `${CONTROL_LABELS[waiting]} now uses ${keyLabel(result.value[waiting])}.`
          : "Changed for this session. Browser storage is unavailable.",
      );
      setWaiting(null);
    };
    window.addEventListener("keydown", capture, true);
    return () => window.removeEventListener("keydown", capture, true);
  }, [waiting]);
  const bindings = settings.value.value.keyBindings;
  return (
    <section class="key-settings" aria-label="Keyboard controls">
      <h3>Keyboard controls</h3>
      <p>
        Choose a control, then press its new key. Escape cancels. Arrow keys and Space stay as
        alternate movement and interact controls. Escape still closes menus.
      </p>
      <div class="key-settings__grid">
        {(Object.keys(CONTROL_LABELS) as Control[]).map((action) => (
          <div class="key-settings__row" key={action}>
            <span>{CONTROL_LABELS[action]}</span>
            <Button
              aria-label={`Change ${CONTROL_LABELS[action].toLowerCase()} key`}
              pressed={waiting === action}
              onClick={() => {
                setMessage(null);
                setWaiting(action);
              }}
            >
              {waiting === action ? "Press a key…" : keyLabel(bindings[action])}
            </Button>
          </div>
        ))}
      </div>
      <Button
        onClick={() => {
          setWaiting(null);
          const saved = settings.update({ keyBindings: DEFAULT_KEY_BINDINGS });
          setMessage(saved ? "Default keys restored." : "Default keys apply for this session.");
        }}
      >
        Reset keys
      </Button>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
