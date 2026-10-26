import { useEffect, useState } from "preact/hooks";
import { Button } from "./components/button";
import { Modal } from "./components/modal";
import { ui } from "./state";
import "./styles/arrival-intro.css";
/** The checked seed premise, with a short optional text crawl. No model-generated or private text. */
export function ArrivalIntro() {
  const premise = ui.arrivalIntro.value,
    reduced = ui.reducedMotion.value;
  const words = premise?.split(/\s+/) ?? [];
  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(reduced ? words.length : 0);
    if (!premise || reduced) return;
    const timer = setInterval(
      () =>
        setShown((count) => {
          const next = Math.min(words.length, count + 1);
          if (next === words.length) clearInterval(timer);
          return next;
        }),
      160,
    );
    return () => clearInterval(timer);
  }, [premise, reduced, words.length]);
  if (!premise) return null;
  const finish = () => ui.gameActions.peek()?.finishIntro?.();
  const complete = reduced || shown >= words.length;
  return (
    <Modal
      open
      title="Arrival in Kithmoor"
      variant="parchment"
      onClose={finish}
      closeOnBackdrop={false}
      class="arrival-intro"
    >
      <div class="arrival-copy">
        <p class="arrival-accessible">{premise}</p>
        <p class="arrival-premise" aria-hidden="true">
          {words.slice(0, complete ? words.length : shown).join(" ") || "\u00a0"}
        </p>
      </div>
      <div class="arrival-actions">
        <Button variant={complete ? "primary" : "secondary"} onClick={finish}>
          {complete ? "Begin investigation" : "Skip intro"}
        </Button>
      </div>
    </Modal>
  );
}
