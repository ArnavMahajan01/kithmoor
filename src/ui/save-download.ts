import type { SaveSlot } from "@persistence/save-slot";
/** Preserve the stored bytes for a damaged-save report too; never repair while exporting. */
export function downloadSave(json: string, slot: SaveSlot): void {
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `kithmoor-${slot}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  // Let the browser consume the download URL before releasing it.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
