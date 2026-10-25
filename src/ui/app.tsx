import { ReportDialog } from "./report-line";
import { TitleSettingsEntry } from "./settings-modal";
import { EndingScreen } from "./ending";
import { Journal } from "./journal";
import { MindInspector } from "./mind-inspector";
import { ToastHost } from "./components/toast";
import { Inventory } from "./inventory";
import { Dialogue, OverheardLog } from "./dialogue";
import { Hud } from "./hud";
import { DevBench } from "./dev-bench";

/** The live HUD, toast stack and optional development bench. */
export function App() {
  return (
    <>
      <TitleSettingsEntry />
      <Hud />
      <Inventory />
      <MindInspector />
      <Journal />
      <EndingScreen />
      <Dialogue />
      <OverheardLog />
      <ReportDialog />
      {import.meta.env.DEV && location.search.includes("uibench") && <DevBench />}
      <ToastHost />
    </>
  );
}
