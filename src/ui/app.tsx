import { ToastHost } from "./components/toast";
import { DebugClock } from "./debug-clock";
import { DevBench } from "./dev-bench";

/**
 * The overlay's root component. Phase 19 gives it only the pieces the foundation needs to be seen working: the toast
 * stack and, in development, a clock from the snapshot (and, with `?uibench`, a test bench). The HUD, panels and menus are added by later phases.
 */
export function App() {
  return (
    <>
      {import.meta.env.DEV && <DebugClock />}
      {import.meta.env.DEV && location.search.includes("uibench") && <DevBench />}
      <ToastHost />
    </>
  );
}
