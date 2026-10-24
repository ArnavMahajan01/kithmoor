import type { SaveSlotSummary } from "@bridge/save-slots";
import type { SaveSlot } from "@persistence/save-slot";
import { Panel } from "./components/panel";
import { Button } from "./components/button";
export function slotLabel(slot: SaveSlot): string {
  return slot === "auto" ? "Autosave" : `Slot ${slot.slice(-1)}`;
}
type Actions = Readonly<
  Record<"save" | "load" | "import" | "export" | "remove", ((slot: SaveSlot) => void) | undefined>
>;
export function SaveSlotCard({
  entry,
  place,
  mode,
  busy,
  actions,
}: {
  entry: SaveSlotSummary;
  place: string;
  mode: "save" | "load";
  busy: boolean;
  actions: Actions;
}) {
  const label = slotLabel(entry.slot).toLowerCase();
  return (
    <Panel variant="parchment" class="save-slot" aria-label={slotLabel(entry.slot)}>
      <div>
        <h3>{slotLabel(entry.slot)}</h3>
        {entry.status === "valid" && entry.meta && entry.savedAt ? (
          <>
            <p>
              Day {entry.meta.day} · {place}
            </p>
            <p>
              <time dateTime={entry.savedAt}>{new Date(entry.savedAt).toLocaleString()}</time>
            </p>
          </>
        ) : (
          <p>
            {entry.status === "invalid"
              ? (entry.problem ?? "This save can't be loaded.")
              : "Empty slot"}
          </p>
        )}
        {entry.slot === "auto" && <small>Updated automatically at dawn.</small>}
      </div>
      <div class="save-slot__actions">
        {entry.status !== "empty" && (
          <Button
            disabled={busy || !actions.export}
            aria-label={`Export ${label}`}
            onClick={() => actions.export?.(entry.slot)}
          >
            Export
          </Button>
        )}
        {entry.status === "invalid" && (
          <Button
            disabled={busy || !actions.remove}
            aria-label={`Delete ${label}`}
            onClick={() => actions.remove?.(entry.slot)}
          >
            Delete
          </Button>
        )}
        {entry.slot !== "auto" && (
          <>
            <Button
              disabled={busy || !actions.import}
              aria-label={`Import into ${label}`}
              onClick={() => actions.import?.(entry.slot)}
            >
              {entry.status === "empty" ? "Import" : "Replace from file"}
            </Button>
            <Button
              variant={mode === "save" ? "primary" : "secondary"}
              disabled={busy || !actions.save}
              aria-label={`Save to ${label}`}
              onClick={() => actions.save?.(entry.slot)}
            >
              {entry.status === "empty" ? "Save" : "Overwrite"}
            </Button>
          </>
        )}
        <Button
          variant={mode === "load" ? "primary" : "secondary"}
          disabled={busy || entry.status !== "valid" || !actions.load}
          aria-label={`Load ${label}`}
          onClick={() => actions.load?.(entry.slot)}
        >
          Load
        </Button>
      </div>
    </Panel>
  );
}
