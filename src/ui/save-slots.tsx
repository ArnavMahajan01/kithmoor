import { downloadSave } from "./save-download";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import type { SaveSlotSummary } from "@bridge/save-slots";
import type { SaveSlot } from "@persistence/save-slot";
import { Modal } from "./components/modal";
import { Button } from "./components/button";
import { SaveSlotCard, slotLabel } from "./save-slot-card";
import { useSimFeed } from "./sim-context";
import "./styles/save-slots.css";

/** One modal replaces the pause menu content. Whole-world validation and storage stay in the bridge. */
export function SaveSlots({ mode, onClose }: { mode: "save" | "load"; onClose: () => void }) {
  const feed = useSimFeed();
  const [slots, setSlots] = useState<SaveSlotSummary[]>([]),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState<SaveSlot | null>(null),
    [message, setMessage] = useState<string | null>(null),
    [error, setError] = useState<string | null>(null);
  const epoch = useRef(0);
  const importInput = useRef<HTMLInputElement>(null);
  const importSlot = useRef<SaveSlot>("manual-1");
  const [removing, setRemoving] = useState<SaveSlot | null>(null);
  async function refresh() {
    const mine = epoch.current;
    setLoading(true);
    setError(null);
    try {
      if (!feed?.listSaves) throw new Error("No save store");
      const next = await feed.listSaves();
      if (mine === epoch.current) setSlots(next);
    } catch {
      if (mine === epoch.current) setError("Save storage is unavailable. Please try again.");
    } finally {
      if (mine === epoch.current) setLoading(false);
    }
  }
  useLayoutEffect(() => {
    epoch.current++;
    void refresh();
    return () => {
      epoch.current++;
    };
  }, [feed]);
  async function act(
    kind: "save" | "load" | "export" | "delete" | "import",
    slot: SaveSlot,
    file?: File,
  ) {
    const mine = epoch.current;
    setBusy(slot);
    setMessage(null);
    setError(null);
    try {
      if (kind === "save") {
        if (!feed?.save) throw new Error("Saving unavailable");
        await feed.save(slot);
        if (mine !== epoch.current) return;
        await refresh();
        if (mine === epoch.current) setMessage(`Saved to ${slotLabel(slot).toLowerCase()}.`);
      } else if (kind === "import") {
        if (!feed?.importSave || !file) throw new Error("Import unavailable");
        const json = await file.text();
        if (mine !== epoch.current) return;
        await feed.importSave(slot, json);
        if (mine !== epoch.current) return;
        await refresh();
        if (mine === epoch.current) setMessage(`Imported into ${slotLabel(slot).toLowerCase()}.`);
      } else if (kind === "export") {
        if (!feed?.exportSave) throw new Error("Export unavailable");
        const json = await feed.exportSave(slot);
        if (mine === epoch.current) {
          downloadSave(json, slot);
          setMessage("Exported the original stored save.");
        }
      } else if (kind === "delete") {
        if (!feed?.deleteSave) throw new Error("Delete unavailable");
        await feed.deleteSave(slot);
        if (mine !== epoch.current) return;
        setRemoving(null);
        await refresh();
        if (mine === epoch.current) setMessage("Damaged save deleted.");
      } else {
        if (!feed?.load) throw new Error("Loading unavailable");
        await feed.load(slot);
        if (mine === epoch.current) setMessage("Save loaded.");
      }
    } catch {
      if (mine === epoch.current)
        setError(
          kind === "save" || kind === "import"
            ? "Saving failed. Your previous save is unchanged."
            : kind === "load"
              ? "This save can't be loaded. Please choose another slot."
              : "The save could not be exported or deleted. Please try again.",
        );
    } finally {
      if (mine === epoch.current) setBusy(null);
    }
  }
  return (
    <Modal
      open
      title={removing ? "Delete damaged save?" : mode === "save" ? "Save Game" : "Load Game"}
      variant="parchment"
      onClose={() => (removing ? setRemoving(null) : onClose())}
      closable={!busy}
      class="save-slots"
    >
      <input
        ref={importInput}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label="Import save file"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void act("import", importSlot.current, file);
        }}
      />
      {removing ? (
        <>
          <p>
            Delete the damaged save in {slotLabel(removing).toLowerCase()}? This cannot be undone.
            Export it first if you want to keep a copy.
          </p>
          {error && <p role="alert">{error}</p>}
          <Button disabled={!!busy} onClick={() => setRemoving(null)}>
            Keep save
          </Button>
          <Button
            disabled={!!busy}
            onClick={() => {
              void act("delete", removing);
            }}
          >
            Delete damaged save
          </Button>
        </>
      ) : (
        <>
          <p>Three manual saves and one automatic save at 06:00.</p>
          {loading && <p role="status">Loading save slots…</p>}
          {message && <p role="status">{message}</p>}
          {error && <p role="alert">{error}</p>}
          <div class="save-slots__list">
            {slots.map((entry) => (
              <SaveSlotCard
                key={entry.slot}
                entry={entry}
                place={entry.meta ? (feed?.places.get(entry.meta.location) ?? "Unknown place") : ""}
                mode={mode}
                busy={loading || !!busy}
                actions={{
                  save: feed?.save
                    ? (slot) => {
                        void act("save", slot);
                      }
                    : undefined,
                  load: feed?.load
                    ? (slot) => {
                        void act("load", slot);
                      }
                    : undefined,
                  import: feed?.importSave
                    ? (slot) => {
                        importSlot.current = slot;
                        importInput.current?.click();
                      }
                    : undefined,
                  export: feed?.exportSave
                    ? (slot) => {
                        void act("export", slot);
                      }
                    : undefined,
                  remove: feed?.deleteSave
                    ? (slot) => {
                        setError(null);
                        setRemoving(slot);
                      }
                    : undefined,
                }}
              />
            ))}
          </div>
          <div class="save-slots__footer">
            <Button disabled={!!busy} onClick={onClose}>
              Back to pause menu
            </Button>
            <Button
              disabled={loading || !!busy}
              onClick={() => {
                void refresh();
              }}
            >
              Refresh saves
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}
