// Dev-only world viewer (specs 052d and 052e). Served by the Vite dev server; never part of the production build.
// This file only connects the page to the pure code in state.ts and render.ts.
import {
  ViewerActionSchema,
  applyAction,
  createViewerState,
  DEFAULT_SEED,
  type ViewerState,
} from "./state";
import { renderApp } from "./render";

const app = document.getElementById("app");
if (!app) throw new Error("viewer page is missing #app");

function seedFromAddress(): number {
  const raw = new URLSearchParams(window.location.search).get("seed");
  const seed = raw === null ? DEFAULT_SEED : Number(raw);
  return Number.isInteger(seed) ? seed : DEFAULT_SEED;
}

const INPUT_IDS = [
  "think-reason",
  "move-to",
  "say-text",
  "pick-object",
  "drop-object",
  "drop-into",
  "give-object",
  "give-to",
  "wait-minutes",
  "wait-label",
  "use-object",
  "use-target",
  "say-to",
] as const;

/** Which picker holds the object for each action that works on one. */
const OBJECT_PICKER: Readonly<Record<string, string>> = {
  pickUp: "pick-object",
  drop: "drop-object",
  give: "give-object",
  use: "use-object",
};
let state: ViewerState = createViewerState(seedFromAddress());

/** Redraws the page, keeping what was typed or chosen in the controls. */
function draw(): void {
  const kept = INPUT_IDS.map((id) => {
    const element = document.getElementById(id);
    return [
      id,
      element instanceof HTMLInputElement || element instanceof HTMLSelectElement
        ? element.value
        : "",
    ] as const;
  });
  const wasQueueing = checked("queue-step");
  app!.innerHTML = renderApp(state);
  const queueBox = document.getElementById("queue-step");
  if (queueBox instanceof HTMLInputElement) queueBox.checked = wasQueueing;
  for (const [id, value] of kept) {
    const element = document.getElementById(id);
    if (value && (element instanceof HTMLInputElement || element instanceof HTMLSelectElement)) {
      element.value = value;
    }
  }
}

function checked(id: string): boolean {
  const element = document.getElementById(id);
  return element instanceof HTMLInputElement && element.checked;
}

function valueOf(id: string): string | undefined {
  const element = document.getElementById(id);
  return element instanceof HTMLInputElement || element instanceof HTMLSelectElement
    ? element.value
    : undefined;
}

document.addEventListener("click", (event) => {
  const target =
    event.target instanceof Element ? event.target.closest<HTMLElement>("[data-action]") : null;
  if (!target) return;
  const raw = {
    type: target.dataset["action"],
    minutes: target.dataset["minutes"],
    npc: target.dataset["npc"],
    mode: target.dataset["mode"],
    reason: valueOf("think-reason"),
    text: valueOf("say-text"),
    to: valueOf("move-to"),
    seed: valueOf("seed-input"),
    objectId: valueOf(OBJECT_PICKER[target.dataset["action"] ?? ""] ?? ""),
    into: valueOf("drop-into") || undefined,
    recipient: valueOf("give-to"),
    target: valueOf("use-target") || undefined,
    addressee: valueOf("say-to") || undefined,
    queue: checked("queue-step"),
    activity: valueOf("wait-label"),
    ...(target.dataset["action"] === "wait" ? { minutes: valueOf("wait-minutes") } : {}),
  };
  const action = ViewerActionSchema.safeParse(raw);
  if (!action.success) {
    state = {
      ...state,
      notice: `Can't do that: ${action.error.issues[0]?.message ?? "bad input"}`,
    };
  } else {
    state = applyAction(state, action.data);
    if (action.data.type === "say") {
      const field = document.getElementById("say-text");
      if (field instanceof HTMLInputElement) field.value = "";
    }
    if (action.data.type === "reset") {
      window.history.replaceState(null, "", `?seed=${action.data.seed}`);
    }
  }
  draw();
});

draw();
