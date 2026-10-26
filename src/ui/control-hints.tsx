import { useEffect, useState } from "preact/hooks";
import { Button } from "./components/button";
import { Panel } from "./components/panel";
import { useSimFeed, useSnapshot } from "./sim-context";
import { settings, type TutorialHintId } from "./settings";
import { controlHintText, nextControlHint } from "./control-hint-text";
import { ui } from "./state";
import "./styles/control-hints.css";
export function ControlHints() {
  const feed = useSimFeed(),
    snapshot = useSnapshot(),
    value = settings.value.value;
  const [current, setCurrent] = useState<TutorialHintId | null>(null);
  const blocked =
    ui.sleeping.value ||
    ui.dayCard.value !== null ||
    !feed ||
    !snapshot ||
    snapshot.paused ||
    Boolean(snapshot.outcome) ||
    ui.titleVisible.value ||
    Boolean(ui.arrivalIntro.value) ||
    ui.newGameOpen.value ||
    ui.modalDepth.value > 0 ||
    ui.openPanel.value !== null;
  const nearby = Boolean(
    snapshot?.actors.some((actor) => actor.location === snapshot.player.location),
  );
  const candidate = nextControlHint(value.seenHints, {
    movement: true,
    talk: nearby,
    journal: Boolean(
      (snapshot?.journalCounts?.clues ?? 0) + (snapshot?.journalCounts?.rumors ?? 0),
    ),
    inspector: nearby && value.inspectorAccess === "always",
    speed: Boolean(snapshot && (snapshot.time.day > 1 || snapshot.time.minute >= 363)),
  });
  useEffect(() => {
    setCurrent(null);
  }, [feed]);
  useEffect(() => {
    if (!value.tutorialHints) {
      setCurrent(null);
      return;
    }
    if (blocked || current || !candidate) return;
    setCurrent(candidate);
    settings.update({ seenHints: [...settings.value.peek().seenHints, candidate] });
  }, [blocked, value.tutorialHints, candidate, current]);
  useEffect(() => {
    if (!current || blocked || !value.tutorialHints) return;
    const timer = setTimeout(() => setCurrent(null), 8000);
    return () => clearTimeout(timer);
  }, [current, blocked, value.tutorialHints]);
  if (blocked || !value.tutorialHints || !current) return null;
  const hint = controlHintText(current, value.keyBindings);
  return (
    <Panel floating class="control-hint" aria-label="Control hint">
      <div role="status">
        <h2>{hint.title}</h2>
        <p>{hint.text}</p>
      </div>
      <Button variant="ghost" aria-label="Dismiss control hint" onClick={() => setCurrent(null)}>
        Got it
      </Button>
    </Panel>
  );
}
