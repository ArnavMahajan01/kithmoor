import { QuitToTitle } from "./quit-to-title";
import { useLayoutEffect, useState } from "preact/hooks";
import { Button } from "./components/button";
import { Modal } from "./components/modal";
import { useSimFeed, useSnapshot } from "./sim-context";
import { ui } from "./state";
import "./styles/ending.css";

/** Final truth comes from the bridge's code-built ending, never a model or UI judgement. */
export function EndingScreen() {
  const feed = useSimFeed(),
    snapshot = useSnapshot(),
    ending = snapshot?.ending;
  const [quitting, setQuitting] = useState(false);
  const finished = Boolean(ending && snapshot?.outcome);
  useLayoutEffect(() => {
    if (!feed || !finished) return;
    ui.close();
    feed.pause();
  }, [feed, finished]);
  if (!feed || !ending || !snapshot?.outcome || ui.openPanel.value !== null || ui.newGameOpen.value)
    return null;
  if (quitting) return <QuitToTitle onClose={() => setQuitting(false)} />;
  return (
    <Modal
      open
      closable={false}
      title={
        snapshot.outcome === "solved"
          ? "Mystery solved"
          : snapshot.outcome === "wrong"
            ? "A wrong accusation"
            : "The mystery remains"
      }
      variant="parchment"
      onClose={() => {}}
      class="ending-screen"
    >
      <p>
        Day {ending.days} · {ending.clues} clues · {ending.liesUncovered} lies uncovered
      </p>
      <div class="ending-summary">{ending.summary}</div>
      <div class="ending-actions">
        <Button
          variant="primary"
          disabled={!ui.gameActions.value}
          onClick={() => {
            ui.newGameOpen.value = true;
          }}
        >
          New Game
        </Button>
        <Button disabled={!ui.gameActions.value} onClick={() => setQuitting(true)}>
          Title
        </Button>
      </div>
    </Modal>
  );
}
