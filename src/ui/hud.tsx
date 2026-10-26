import { eventCode, keyLabel } from "@bridge/key-bindings";
import { settings } from "./settings";
import { SettingsModal } from "./settings-modal";
import { CreditsScreen } from "./credits-screen";
import { QuitToTitle } from "./quit-to-title";
import { SaveSlots } from "./save-slots";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { Button } from "./components/button";
import { Icon } from "./components/icon";
import { Modal } from "./components/modal";
import { Panel } from "./components/panel";
import { Tooltip } from "./components/tooltip";
import { describeModelStatus, type ModelState } from "@bridge/model-status";
import type { IconName } from "./icons";
import { formatGameTime } from "./debug-clock";
import { useSimFeed, useSnapshot } from "./sim-context";
import { dialogueAction } from "./dialogue";
import { inventoryAction } from "./inventory";
import { ui } from "./state";
import "./styles/hud.css";

const CONTROL_ACTIONS = {
  Interact: "interact",
  Talk: "talk",
  Give: "give",
  Inventory: "inventory",
  Journal: "journal",
} as const;
const ACTIONS = [
  { label: "Interact", key: "E", icon: "interact" },
  { label: "Talk", key: "T", icon: "talk" },
  { label: "Give", key: "G", icon: "give" },
  { label: "Inventory", key: "I", icon: "inventory" },
  { label: "Journal", key: "J", icon: "journal" },
] as const;

/** Placeholder handlers required by 275/276; do not send invented game actions. */
function unavailable(label: string): void {
  ui.toast(`${label} is not available yet.`);
}

/** Uses the existing sim day boundaries; UI imports sim types only. */
export function clockIcon(minute: number): IconName {
  if (minute < 300 || minute >= 1260) return "moon";
  if (minute < 420) return "dawn";
  if (minute >= 1080) return "dusk";
  return "sun";
}

function typing(target: EventTarget | null): boolean {
  return (
    target instanceof Element && !!target.closest("input, textarea, select, [contenteditable]")
  );
}

export function Hud() {
  const feed = useSimFeed();
  const snapshot = useSnapshot();
  const [menu, setMenu] = useState(false);
  const revision = ui.worldRevision.value;

  useLayoutEffect(() => {
    if (!feed) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        typing(event.target) ||
        typing(document.activeElement) ||
        ui.inputBlocked()
      )
        return;
      if (event.key === "Escape") {
        event.preventDefault();
        if (ui.openPanel.peek() === "inventory") ui.close();
        else setMenu(true);
        return;
      }
      const keys = settings.value.peek().keyBindings;
      const action = ACTIONS.find(({ label }) => keys[CONTROL_ACTIONS[label]] === eventCode(event));
      if (!action) return;
      event.preventDefault();
      // Keep E from also reaching the world's existing interaction listener on window.
      event.stopPropagation();
      if (!dialogueAction(feed, action.label) && !inventoryAction(feed, action.label))
        unavailable(action.label);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [feed]);

  useLayoutEffect(() => {
    setMenu(false);
  }, [feed, revision]);

  if (!feed || !snapshot) return null;
  const keys = settings.value.value.keyBindings;
  const place = feed.places.get(snapshot.player.location);
  return (
    <>
      <div class="hud-clock-group">
        <Panel floating class="hud-clock" aria-label="Game time">
          <Icon name={clockIcon(snapshot.time.minute)} size="bar" />
          <span>{formatGameTime(snapshot.time).replace(", ", " · ")}</span>
        </Panel>
        <Panel floating class="hud-speed" aria-label="Game speed">
          {[1, 2, 4].map((speed) => (
            <Button
              key={speed}
              pressed={(snapshot.requestedSpeed ?? snapshot.speed) === speed}
              onClick={() => feed.setSpeed(speed)}
              aria-label={`Speed ${speed}×`}
            >
              {speed}×
            </Button>
          ))}
          <Button icon="pause" aria-label="Pause menu" onClick={() => setMenu(true)} />
          <ModelDot />
        </Panel>
        {(snapshot.adaptiveTimeScale ?? 1) < 1 && !snapshot.paused && (
          <Panel floating class="hud-time-hint" role="status">
            Time slows while nearby villagers think.
          </Panel>
        )}
      </div>
      {place && (
        <Panel floating class="hud-place" aria-label="Current location">
          <span key={snapshot.player.location} class="hud-place-name">
            {place}
          </span>
        </Panel>
      )}
      <Panel floating class="hud-actions" aria-label="Actions">
        {ACTIONS.map((action) => (
          <Tooltip
            key={action.key}
            text={`${action.label} (${keyLabel(keys[CONTROL_ACTIONS[action.label]])})`}
          >
            <Button
              icon={action.icon}
              aria-label={`${action.label} (${keyLabel(keys[CONTROL_ACTIONS[action.label]])})`}
              onClick={() => {
                if (!dialogueAction(feed, action.label) && !inventoryAction(feed, action.label))
                  unavailable(action.label);
              }}
            >
              <kbd>{keyLabel(keys[CONTROL_ACTIONS[action.label]])}</kbd>
              {action.label === "Journal" && ui.journalUnread.value && (
                <span class="journal-new" role="img" aria-label="New journal entries">
                  ✦
                </span>
              )}
            </Button>
          </Tooltip>
        ))}
      </Panel>
      {menu && <PauseMenu onClose={() => setMenu(false)} />}
    </>
  );
}

const MODEL_ICON: Record<ModelState, IconName> = {
  offline: "mind",
  checking: "info",
  ready: "verified",
  busy: "clock",
  down: "alert",
};

/**
 * The model status dot (spec 279): green when the language model is ready, amber when calls are waiting or slow, red when
 * it is not answering, grey when it is offline or being checked. The state is an icon as well as a colour, and the
 * text on hover and for screen readers says it in words with the queue.
 */
export function ModelDot() {
  const feed = useSimFeed();
  if (!feed) return null;
  const status = feed.modelStatus.value;
  const text = describeModelStatus(status);
  return (
    <Tooltip text={text} placement="bottom">
      <span
        class={`hud-model hud-model--${status.state}`}
        role="img"
        tabIndex={0}
        aria-label={`Language model status: ${text}`}
      >
        <Icon name={MODEL_ICON[status.state]} size="inline" />
      </span>
    </Tooltip>
  );
}

function PauseMenu({ onClose }: { onClose: () => void }) {
  const feed = useSimFeed();
  const [view, setView] = useState<"pause" | "save" | "load" | "settings" | "quit" | "credits">(
    "pause",
  );
  const wasPaused = useRef(true);
  useLayoutEffect(() => {
    if (!feed) return undefined;
    const alreadyPaused = feed.snapshot.peek()?.paused ?? true;
    wasPaused.current = alreadyPaused;
    const revision = ui.worldRevision.peek();
    feed.pause();
    return () => {
      if (
        (!alreadyPaused || revision !== ui.worldRevision.peek()) &&
        !feed.snapshot.peek()?.outcome
      )
        feed.resume();
    };
  }, [feed]);
  if (view === "credits") return <CreditsScreen onClose={() => setView("pause")} />;
  if (view === "quit") return <QuitToTitle onClose={() => setView("pause")} />;
  if (view === "settings") return <SettingsModal onClose={() => setView("pause")} />;
  if (view !== "pause") return <SaveSlots mode={view} onClose={() => setView("pause")} />;
  return (
    <Modal open title="Paused" onClose={onClose} class="hud-pause">
      <Button
        variant="primary"
        icon="play"
        onClick={() => {
          if (wasPaused.current) feed?.resume();
          onClose();
        }}
      >
        Resume
      </Button>
      <Button icon="save" onClick={() => setView("save")}>
        Save
      </Button>
      <Button icon="load" onClick={() => setView("load")}>
        Load
      </Button>
      <Button icon="settings" onClick={() => setView("settings")}>
        Settings
      </Button>
      <Button onClick={() => setView("credits")}>Credits</Button>
      <Button icon="exit" onClick={() => setView("quit")}>
        Quit to Title
      </Button>
    </Modal>
  );
}
