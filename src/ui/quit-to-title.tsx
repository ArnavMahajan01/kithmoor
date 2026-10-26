import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { Button } from "./components/button";
import { Modal } from "./components/modal";
import { useSimFeed } from "./sim-context";
import { ui } from "./state";
import "./styles/quit-to-title.css";
/** Saving resolves only after persistence; failed storage must never discard a running investigation. */
export function QuitToTitle({ onClose }: { onClose: () => void }) {
  const feed = useSimFeed();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState<string | null>(null);
  const epoch = useRef(0);
  useLayoutEffect(() => {
    epoch.current++;
    return () => {
      epoch.current++;
    };
  }, [feed]);
  async function leave(save: boolean) {
    if (busy) return;
    const mine = epoch.current,
      actions = ui.gameActions.peek();
    if (!actions) return;
    setBusy(true);
    setError(null);
    try {
      if (save) {
        if (!feed?.save)
          throw new Error("Saving is unavailable. Your investigation is still open.");
        await feed.save("auto");
      }
      if (mine === epoch.current && actions === ui.gameActions.peek()) actions.title();
    } catch (cause) {
      if (mine === epoch.current)
        setError(
          cause instanceof Error
            ? cause.message
            : "The save failed. Your investigation is still open.",
        );
    } finally {
      if (mine === epoch.current) setBusy(false);
    }
  }
  return (
    <Modal
      open
      title="Return to title?"
      onClose={onClose}
      closable={!busy}
      closeOnBackdrop={false}
      class="quit-to-title"
    >
      <p>
        Save this investigation before leaving? Save and return updates the autosave. Your manual
        save slots stay available.
      </p>
      {error && <p role="alert">{error}</p>}
      <div class="quit-actions">
        <Button disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={busy || !ui.gameActions.value} onClick={() => void leave(false)}>
          Return without saving
        </Button>
        <Button
          variant="primary"
          disabled={busy || !ui.gameActions.value}
          onClick={() => void leave(true)}
        >
          {busy ? "Saving…" : "Save and return"}
        </Button>
      </div>
    </Modal>
  );
}
