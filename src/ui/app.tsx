import { SleepScreen, MorningCard } from "./sleep-screen";
import { ControlHints } from "./control-hints";
import { ArrivalIntro } from "./arrival-intro";
import { NewGameDialog } from "./new-game-dialog";
import { ReportDialog } from "./report-line";
import { TitleScreen } from "./title-screen";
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
      <TitleScreen />
      <NewGameDialog />
      <ArrivalIntro />
      <ControlHints />
      <SleepScreen />
      <MorningCard />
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
