import { Panel } from "./components/panel";
import { useSnapshot } from "./sim-context";

/** "Day 1, 07:40" from a game time. The overlay formats it itself: `ui` may not import sim code, only its types. */
export function formatGameTime(time: { day: number; minute: number }): string {
  const hours = Math.floor(time.minute / 60);
  const minutes = time.minute % 60;
  return `Day ${time.day}, ${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/** Development only (spec 264): the game time from the newest snapshot, to see the sim reaching the overlay. */
export function DebugClock() {
  const snapshot = useSnapshot();
  return (
    <Panel variant="ink" floating class="ui-debug-clock" aria-label="Game time">
      {snapshot ? formatGameTime(snapshot.time) : "no world"}
    </Panel>
  );
}
