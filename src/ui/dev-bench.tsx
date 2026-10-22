import { useState } from "preact/hooks";
import { Button } from "./components/button";
import { Modal } from "./components/modal";
import { Panel } from "./components/panel";
import { TextInput } from "./components/text-input";
import { ui, type ToastKind } from "./state";

const KINDS: readonly { kind: ToastKind; message: string }[] = [
  { kind: "info", message: "Mara left the well." },
  { kind: "clue", message: "A new clue: the chapel key is missing." },
  { kind: "rumor", message: "Tom says Elda saw a light at the chapel." },
  { kind: "warning", message: "Mara is upset with you." },
];

let next = 0;

/**
 * Development only (`?uibench` on the game's address): a small panel over the live village to try the overlay in the
 * real game: a text field (typing W must not walk the player), a modal (the keys stay blocked while it is open) and
 * toasts. Not in the production build.
 */
export function DevBench() {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Panel floating gem="sim" class="ui-dev-bench" aria-label="UI test bench">
        <div class="ui-dev-bench__row">
          <TextInput
            label="Type here"
            placeholder="Type here: W A S D"
            value={text}
            onInput={setText}
          />
        </div>
        <div class="ui-dev-bench__row">
          <Button
            onClick={() => {
              const pick = KINDS[next++ % KINDS.length];
              if (pick) ui.toast(pick.message, pick.kind);
            }}
          >
            Toast
          </Button>
          <Button onClick={() => setOpen(true)}>Modal</Button>
        </div>
        <span class="ui-dev-bench__state">
          keys {ui.inputBlocked() ? "kept by the overlay" : "go to the game"}
        </span>
      </Panel>
      <Modal open={open} title="A modal over the village" onClose={() => setOpen(false)}>
        <p class="ui-selectable">
          The village keeps running behind it. Tab stays in here, Esc closes it, and W does not walk
          the player.
        </p>
        <div class="ui-dev-bench__row">
          <Button variant="primary" onClick={() => setOpen(false)}>
            Okay
          </Button>
        </div>
      </Modal>
    </>
  );
}
