import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { ui } from "../state";
import { Button } from "./button";
import { cx } from "./classes";
import { trapTarget } from "./keyboard";
import type { PanelVariant } from "./panel";

export interface ModalProps {
  open: boolean;
  /** Non-dismissable screens such as the final ending still retain focus trapping. */
  closable?: boolean;
  /** Called for `Esc`, the close button and a click on the backdrop; the host closes the modal. */
  onClose: () => void;
  title: string;
  variant?: PanelVariant;
  /** A click on the backdrop closes the modal. On by default. */
  closeOnBackdrop?: boolean;
  class?: string;
  children?: ComponentChildren;
}

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

let nextTitle = 1;

/** The focusable elements inside `root`, in tab order. O(n) in the number of descendants. */
function focusablesIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) =>
      !element.hasAttribute("disabled") && element.getAttribute("aria-hidden") !== "true",
  );
}

/**
 * A centred dialog over a backdrop (spec 267). Focus moves into it when it opens and is trapped there (`Tab` cycles),
 * `Esc` closes it, and focus returns to what had it before. While it is open, game keys do not move the player
 * (`ui.modalDepth`). Opens with a stepped fade and a 4 px rise over about 150 ms; none of that under reduced motion.
 */
export function Modal(props: ModalProps) {
  if (!props.open) return null;
  return <ModalDialog {...props} />;
}

function ModalDialog(props: ModalProps) {
  const {
    onClose,
    title,
    variant = "ink",
    closeOnBackdrop = true,
    closable = true,
    class: className,
    children,
  } = props;
  const dialog = useRef<HTMLDivElement>(null);
  const canClose = useRef(closable);
  canClose.current = closable;
  const close = useRef(onClose);
  close.current = onClose;
  const titleId = useRef(`ui-modal-title-${nextTitle++}`);

  // A layout effect, so closing gives the keys and the focus back at once: Preact 11 runs the cleanup of a passive
  // effect only after the next paint.
  useLayoutEffect(() => {
    const root = dialog.current;
    if (!root) return undefined;
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    ui.modalOpened(1);
    (focusablesIn(root)[0] ?? root).focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        if (canClose.current) close.current();
        return;
      }
      if (event.key !== "Tab") return;
      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const target = trapTarget({
        items: focusablesIn(root),
        active,
        root,
        inside: root.contains(active),
        shift: event.shiftKey,
      });
      if (target) {
        event.preventDefault();
        target.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      ui.modalOpened(-1);
      if (before?.isConnected) before.focus();
    };
  }, []);

  return (
    <div
      class="ui-backdrop"
      onMouseDown={(event) => {
        if (closable && closeOnBackdrop && event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId.current}
        tabIndex={-1}
        class={cx(
          "ui-modal",
          "frame-modal",
          variant === "parchment" && "frame-modal-parchment",
          "frame-gem",
          className,
        )}
      >
        <header class="ui-modal__header">
          <h2 id={titleId.current} class="ui-modal__title">
            {title}
          </h2>
          {closable && (
            <Button
              variant="ghost"
              icon="close"
              aria-label="Close"
              class="ui-modal__close"
              onClick={onClose}
            />
          )}
        </header>
        <div class="ui-modal__body">{children}</div>
      </div>
    </div>
  );
}
