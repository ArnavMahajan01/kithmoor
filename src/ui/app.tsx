import { ToastHost } from "./components/toast";
import { Inventory } from "./inventory";
import { Hud } from "./hud";
import { DevBench } from "./dev-bench";

/** The live HUD, toast stack and optional development bench. */
export function App() {
  return (
    <>
      <Hud />
      <Inventory />
      {import.meta.env.DEV && location.search.includes("uibench") && <DevBench />}
      <ToastHost />
    </>
  );
}
