// The map editor page (spec 220e; `npm run editor`). Dev only: served by the Vite dev server, never in the game's
// build. This file only starts the app and its panels; the work is in app.ts, state/, viewport/ and ui/.
import { EditorApp } from "./app";
import { toast } from "./ui/dom";
import { setupHelp } from "./ui/help";
import { setupPlaytest } from "./ui/playtest";
import { setupPrefabs } from "./ui/prefabs";
import { setupProblems } from "./ui/problems";
import { setupMarkerTools } from "./ui/marker-tools";
import { setupInspector } from "./ui/inspector";
import { setupOutliner } from "./ui/outliner";
import { setupStatus } from "./ui/status";
import { BottomTabs } from "./ui/bottom-tabs";
import { setupEditControls } from "./ui/edit-controls";
import { setupFeatureTools } from "./ui/feature-tools";
import { setupGroundPanel } from "./ui/ground-panel";
import { setupScatterPanel } from "./ui/scatter-panel";
import { setupImport } from "./ui/import";
import { setupLibrary } from "./ui/library";
import { Toolbar } from "./ui/toolbar";
import { setupTransform } from "./ui/transform-controls";

try {
  const app = await EditorApp.start();
  const toolbar = new Toolbar(document.getElementById("toolbar")!, app);
  app.transform = setupTransform(app, toolbar);
  const tabs = new BottomTabs(
    document.getElementById("bottom-tabs")!,
    document.getElementById("browser")!,
  );
  const library = setupLibrary(app, tabs);
  setupImport(app, toolbar, library.makeThumb);
  setupEditControls(app, toolbar, tabs);
  setupGroundPanel(app, toolbar);
  setupScatterPanel(app, toolbar);
  app.features = setupFeatureTools(app, toolbar);
  setupMarkerTools(app, toolbar, tabs);
  setupProblems(app, tabs);
  setupPrefabs(app, toolbar, tabs);
  setupPlaytest(app, toolbar, tabs);
  setupHelp(app, toolbar);
  setupStatus(document.getElementById("status")!, app);
  setupOutliner(document.getElementById("outliner")!, app);
  setupInspector(document.getElementById("inspector")!, app);
  (window as { editor?: EditorApp }).editor = app;
  document.body.dataset["ready"] = "1";
} catch (error) {
  toast(error instanceof Error ? error.message : String(error), "bad", 60_000);
  throw error;
}
