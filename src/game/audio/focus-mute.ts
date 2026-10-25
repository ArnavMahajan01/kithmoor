import type { AudioManager } from "./audio-manager";

/** Master-only muting preserves all three mix preferences and keeps the village clock independent. */
export function createFocusMute(
  audio: Pick<AudioManager, "setMuted">,
  windowTarget: EventTarget,
  documentTarget: EventTarget & { readonly hidden: boolean; hasFocus(): boolean },
  initial = true,
) {
  let enabled = initial,
    focused = documentTarget.hasFocus(),
    disposed = false;
  const apply = () => {
    if (!disposed) audio.setMuted(enabled && (documentTarget.hidden || !focused));
  };
  const blur = () => {
    focused = false;
    apply();
  };
  const focus = () => {
    focused = true;
    apply();
  };
  const visibility = () => {
    focused = documentTarget.hasFocus();
    apply();
  };
  windowTarget.addEventListener("blur", blur);
  windowTarget.addEventListener("focus", focus);
  documentTarget.addEventListener("visibilitychange", visibility);
  apply();
  return {
    setEnabled(value: boolean) {
      enabled = value;
      apply();
    },
    dispose() {
      disposed = true;
      windowTarget.removeEventListener("blur", blur);
      windowTarget.removeEventListener("focus", focus);
      documentTarget.removeEventListener("visibilitychange", visibility);
    },
  };
}
