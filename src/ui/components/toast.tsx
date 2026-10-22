import { useEffect } from "preact/hooks";
import { TOAST_MS, ui, type Toast as ToastData, type ToastKind } from "../state";
import type { IconName } from "../icons";
import { cx } from "./classes";
import { Icon } from "./icon";

const ICON: Record<ToastKind, IconName> = {
  info: "info",
  clue: "clue",
  rumor: "rumor",
  warning: "alert",
};

/** One notification: an ink panel with an icon, gone after 4 seconds. Pops in with a small overshoot. */
export function Toast(props: { toast: ToastData }) {
  const { id, kind, message } = props.toast;
  useEffect(() => {
    const timer = setTimeout(() => ui.dismissToast(id), TOAST_MS);
    return () => clearTimeout(timer);
  }, [id]);
  return (
    <div role="status" class={cx("ui-toast", "frame-ink", `ui-toast--${kind}`)}>
      <Icon name={ICON[kind]} size="bar" />
      <span class="ui-toast__text">{message}</span>
    </div>
  );
}

/** The toast stack at the top right (spec 269): at most three on screen, the rest wait in the store's queue. */
export function ToastHost() {
  const toasts = ui.toasts.value;
  return (
    <div class="ui-toasts" aria-live="polite">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
