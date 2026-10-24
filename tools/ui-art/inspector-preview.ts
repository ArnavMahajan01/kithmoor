import { mountDialoguePreview } from "./dialogue-preview";
import { ui } from "../../src/ui/state";
import { npcId } from "../../src/shared/ids";
/** Existing real-worker preview with its dialogue closed and inspector selected. */
export async function mountInspectorPreview(host: HTMLElement): Promise<void> {
  await mountDialoguePreview(host);
  const badge = document.body.querySelector("p");
  if (badge) {
    badge.textContent = "Mind Inspector preview · scripted model · village backdrop";
    badge.style.top = "auto";
    badge.style.bottom = "0";
    badge.style.right = "auto";
  }
  ui.selectNpc(npcId("npc:tom"));
  ui.open("inspector");
}
