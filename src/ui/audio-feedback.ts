import { effect } from "@preact/signals";
import type { AudioCue } from "@bridge/audio-cue";
import type { UiStore } from "./state";

/** Coalesce a control activation and its resulting panel/modal transition into one cue. */
export function createAudioFeedback(root: HTMLElement, store: UiStore) {
  const listeners = new Set<(cue: AudioCue) => void>();
  let panel = store.openPanel.peek(),
    depth = store.modalDepth.peek();
  let pending: AudioCue | null = null,
    timer: ReturnType<typeof setTimeout> | null = null;
  const emit = (cue: AudioCue) => {
    for (const listener of listeners) listener(cue);
  };
  function schedule(cue: AudioCue) {
    if (cue !== "click" || pending === null) pending = cue;
    timer ??= setTimeout(() => {
      timer = null;
      const next = pending;
      pending = null;
      if (next) emit(next);
    }, 0);
  }
  const stop = effect(() => {
    const nextPanel = store.openPanel.value,
      nextDepth = store.modalDepth.value;
    if (nextPanel !== panel || nextDepth !== depth) {
      const opening = nextDepth > depth || (nextPanel !== null && nextPanel !== panel);
      schedule(opening ? "panel-open" : "panel-close");
    }
    panel = nextPanel;
    depth = nextDepth;
  });
  const click = (event: Event) => {
    const control =
      event.target instanceof Element
        ? event.target.closest("button, a[href], input[type=checkbox], input[type=radio], select")
        : null;
    if (control && !control.matches(":disabled, [aria-disabled=true]")) schedule("click");
  };
  root.addEventListener("click", click, true);
  return {
    emit,
    subscribe(listener: (cue: AudioCue) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose() {
      stop();
      root.removeEventListener("click", click, true);
      if (timer !== null) clearTimeout(timer);
      pending = null;
      listeners.clear();
    },
  };
}
