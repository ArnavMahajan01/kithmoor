import { AudioSettings } from "./audio-settings";
import { ReportExport } from "./report-export";
import { AccessibilitySettings } from "./accessibility-settings";
import { GameSettings } from "./game-settings";
import { ModelSettings } from "./model-settings";
import { useState } from "preact/hooks";
import { Modal } from "./components/modal";
import { Tabs } from "./components/tabs";
import { Button } from "./components/button";
import { ui } from "./state";
import "./styles/settings.css";
const TABS = [
  { id: "model", label: "Model" },
  { id: "game", label: "Game" },
  { id: "audio", label: "Audio" },
  { id: "accessibility", label: "Accessibility" },
  { id: "reports", label: "Reports" },
];
export function SettingsModal({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState("model");
  return (
    <Modal open title="Settings" onClose={onClose} class="settings-modal">
      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Settings sections">
        <div class="settings-fields">
          {tab === "model" && <ModelSettings />}
          {tab === "game" && <GameSettings />}
          {tab === "audio" && <AudioSettings />}
          {tab === "reports" && <ReportExport />}
          {tab === "accessibility" && <AccessibilitySettings />}
        </div>
      </Tabs>
    </Modal>
  );
}
/** Title entry is ready for the title state's scheduled menu, without starting a worker. */
export function TitleSettingsEntry() {
  return ui.titleVisible.value ? (
    <div class="title-settings-entry">
      <Button onClick={() => ui.open("settings")}>Settings</Button>
      {ui.openPanel.value === "settings" && <SettingsModal onClose={() => ui.close()} />}
    </div>
  ) : null;
}
