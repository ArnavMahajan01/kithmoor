import { useEffect } from "preact/hooks";
import { Button } from "./components/button";
import { Panel } from "./components/panel";
import { ui } from "./state";
import "./styles/sleep.css";
export function SleepScreen() {
  const active = ui.sleeping.value;
  return (
    <div class={`sleep-screen${active ? " sleep-screen--active" : ""}`} aria-hidden={!active}>
      <div role={active ? "status" : undefined}>
        <h2>Resting at the inn</h2>
        <p>Village life continues through the night.</p>
      </div>
    </div>
  );
}
export function MorningCard() {
  const day = ui.dayCard.value;
  useEffect(() => {
    if (day === null) return;
    const timer = setTimeout(() => {
      ui.dayCard.value = null;
    }, 2000);
    return () => clearTimeout(timer);
  }, [day]);
  if (day === null) return null;
  return (
    <div class="morning-card">
      <Panel variant="parchment">
        <h2>Day {day} — Morning</h2>
        <Button
          variant="secondary"
          aria-label="Dismiss day card"
          onClick={() => {
            ui.dayCard.value = null;
          }}
        >
          Continue
        </Button>
      </Panel>
    </div>
  );
}
