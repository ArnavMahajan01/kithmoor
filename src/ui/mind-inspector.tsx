import { eventCode } from "@bridge/key-bindings";
import { settings } from "./settings";
import { Tabs } from "./components/tabs";
import { describePlanStep } from "./inspector-plan";
import { useNpcMind } from "./use-npc-mind";
import { useLayoutEffect, useState } from "preact/hooks";
import type { NpcId } from "@shared/ids";
import { Button } from "./components/button";
import { Panel } from "./components/panel";
import { useSimFeed } from "./sim-context";
import { ui } from "./state";
import "./styles/inspector.css";

/** Read-only mind panel; selection is UI state and never changes a villager. */
export function MindInspector() {
  const feed = useSimFeed();
  const [tab, setTab] = useState("current");
  const access = ui.inspectorAccess.value;
  const selected = ui.selectedNpc.value;
  const mind = useNpcMind(
    feed,
    access === "always" && ui.openPanel.value === "inspector" ? selected : null,
  );
  useLayoutEffect(() => {
    if (!feed || access !== "always") {
      if (ui.openPanel.peek() === "inspector") ui.close();
      return;
    }
    const key = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        ui.inputBlocked()
      )
        return;
      if (
        event.target instanceof Element &&
        event.target.closest("input,textarea,select,[contenteditable]")
      )
        return;
      if (eventCode(event) === settings.value.peek().keyBindings.inspector) {
        event.preventDefault();
        ui.toggle("inspector");
      } else if (event.key === "Escape" && ui.openPanel.peek() === "inspector") {
        event.preventDefault();
        ui.close();
      }
    };
    document.addEventListener("keydown", key, true);
    return () => document.removeEventListener("keydown", key, true);
  }, [feed, access]);
  if (!feed || access !== "always" || ui.openPanel.value !== "inspector") return null;
  const id = ui.selectedNpc.value;
  return (
    <Panel floating gem="mind" class="mind-inspector" aria-label="Mind Inspector">
      <header class="inspector-header">
        <h2>{id ? (feed.people.get(id) ?? "Villager") : "Mind Inspector"}</h2>
        <Button aria-label="Close Mind Inspector" onClick={() => ui.close()}>
          Close
        </Button>
      </header>
      {id && <p class="inspector-role">{feed.roles?.get(id) ?? "Villager"}</p>}
      <label>
        Villager
        <select
          aria-label="Inspect villager"
          value={id ?? ""}
          onChange={(event) =>
            ui.selectNpc(event.currentTarget.value ? (event.currentTarget.value as NpcId) : null)
          }
        >
          <option value="">Choose a villager</option>
          {[...feed.people].map(([npc, name]) => (
            <option key={npc} value={npc}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {id && mind && (
        <div class="inspector-content">
          <Tabs
            label="Mind sections"
            value={tab}
            onChange={setTab}
            tabs={[
              { id: "current", label: "Now" },
              { id: "goals", label: "Goals" },
              { id: "memories", label: "Memories" },
              { id: "relationships", label: "People" },
              ...(import.meta.env.DEV ? [{ id: "debug", label: "Debug" }] : []),
            ]}
          >
            {tab === "current" && (
              <div>
                {" "}
                <h3>Current thought</h3>
                <p aria-live="polite">{mind.thinking ? "Thinking…" : "Not thinking right now"}</p>
                <p>{mind.thought ?? "No thought yet."}</p>
                <h3>Intent</h3>
                <p>{mind.intent ?? "No intent yet."}</p>
                <h3>Plan</h3>
                {mind.plan.length ? (
                  <ol>
                    {mind.plan.map((step, index) => (
                      <li key={index}>{describePlanStep(step, feed)}</li>
                    ))}
                  </ol>
                ) : (
                  <p>No queued steps.</p>
                )}
              </div>
            )}
            {tab === "goals" && (
              <div>
                {" "}
                <h3>Goals</h3>
                {mind.goals.length ? (
                  <ul>
                    {mind.goals.map((goal) => (
                      <li key={goal}>
                        {mind.pinnedGoals.includes(goal) ? "Pinned: " : ""}
                        {goal}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No goals yet.</p>
                )}
                <h3>Needs</h3>
                <p>Mood: {mind.mood || "Unknown"}</p>
                <label>
                  Energy <meter aria-label="Energy" min={0} max={100} value={mind.energy} />{" "}
                  {mind.energy}
                  /100
                </label>
                <label>
                  Hunger <meter aria-label="Hunger" min={0} max={100} value={mind.hunger} />{" "}
                  {mind.hunger}
                  /100
                </label>
              </div>
            )}
            {tab === "memories" && (
              <div>
                {" "}
                <h3>Memories from the last decision</h3>
                {mind.topMemories.length ? (
                  <ul>
                    {mind.topMemories.map((memory, index) => (
                      <li key={index}>
                        <p>{memory.text}</p>
                        <small>
                          {memory.relativeTime ?? ""} ·{" "}
                          <span aria-label={`Importance ${memory.importance} out of 10`}>
                            {"●".repeat(memory.importance)}
                            {"○".repeat(10 - memory.importance)}
                          </span>
                        </small>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No memories included in a decision yet.</p>
                )}
              </div>
            )}
            {tab === "relationships" && (
              <div>
                {" "}
                <h3>Opinion of you</h3>
                <p>{mind.opinionOfPlayer || "No opinion formed yet."}</p>
                <h3>Relationships</h3>
                <ul>
                  {mind.relationships.map((relationship) => (
                    <li key={relationship.with}>
                      <strong>
                        {relationship.with === "player"
                          ? "You"
                          : (feed.people.get(relationship.with) ?? "Villager")}
                      </strong>
                      : {relationship.phrase ?? "no strong feelings yet"}. {relationship.note}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {import.meta.env.DEV && tab === "debug" && (
              <div class="inspector-debug">
                <h3>Last decision call</h3>
                {mind.debug ? (
                  <>
                    <p>
                      Version: {mind.debug.promptVersion} · Latency: {mind.debug.latencyMs} ms
                    </p>
                    <h4>Prompt</h4>
                    <pre>{mind.debug.prompt}</pre>
                    <h4>Raw model output</h4>
                    <pre>{mind.debug.raw}</pre>
                    <h4>Recent claim results</h4>
                    <pre>{mind.debug.claims.join("\n") || "No checked claims."}</pre>
                  </>
                ) : (
                  <p>No completed decision call yet.</p>
                )}
              </div>
            )}
          </Tabs>
        </div>
      )}
      {id && !mind && <p>Waiting for this villager’s mind…</p>}
      {!id && <p>Click a villager in the village, or choose one above.</p>}
    </Panel>
  );
}
