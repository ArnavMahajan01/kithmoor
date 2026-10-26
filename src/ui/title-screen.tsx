import { CreditsScreen } from "./credits-screen";
import { useEffect, useState } from "preact/hooks";
import { latestTitleSave, listTitleSaves } from "@bridge/title-saves";
import type { SaveSlotSummary } from "@bridge/save-slots";
import { Panel } from "./components/panel";
import { Button } from "./components/button";
import { SettingsModal } from "./settings-modal";
import { ui } from "./state";
import "./styles/title.css";

export function TitleScreen() {
  const [credits, setCredits] = useState(false);
  const visible = ui.titleVisible.value;
  const [slots, setSlots] = useState<readonly SaveSlotSummary[]>([]),
    [storageError, setStorageError] = useState(false);
  useEffect(() => {
    if (!visible) return;
    let active = true;
    setSlots([]);
    setStorageError(false);
    void listTitleSaves()
      .then((value) => {
        if (active) setSlots(value);
      })
      .catch(() => {
        if (active) setStorageError(true);
      });
    return () => {
      active = false;
    };
  }, [visible]);
  if (!visible) return null;
  const latest = latestTitleSave(slots),
    actions = ui.gameActions.value;
  return (
    <main class="title-screen" aria-label="Kithmoor title screen">
      <Panel class="title-card" gem="player">
        <p class="title-kicker">A village mystery</p>
        <h1>Kithmoor</h1>
        <p class="title-description">Everyone has a story. Follow the missing relic.</p>
        <nav class="title-actions" aria-label="Main menu">
          <Button
            variant="primary"
            disabled={!actions}
            onClick={() => {
              ui.newGameOpen.value = true;
            }}
          >
            New Game
          </Button>
          {latest && (
            <Button
              disabled={!actions?.continueGame}
              onClick={() => actions?.continueGame?.(latest.slot)}
            >
              Continue
            </Button>
          )}
          <Button onClick={() => ui.open("settings")}>Settings</Button>
          <Button onClick={() => setCredits(true)}>Credits</Button>
          {actions?.quit && <Button onClick={() => actions.quit?.()}>Quit</Button>}
        </nav>
        {(storageError || ui.titleError.value) && (
          <p role="alert" class="title-message">
            {ui.titleError.value ??
              "Saved games could not be checked. You can still start a new game."}
          </p>
        )}
      </Panel>
      {ui.openPanel.value === "settings" && <SettingsModal onClose={() => ui.close()} />}
      {credits && <CreditsScreen onClose={() => setCredits(false)} />}
    </main>
  );
}
