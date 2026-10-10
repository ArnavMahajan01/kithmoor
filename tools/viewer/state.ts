import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import type { NpcId, ObjectId } from "@shared/ids";
import { STARTER_NPCS } from "@content/npcs";
import { performAction, type PerformOutcome } from "@sim/actions/executor";
import { setPlan } from "@sim/actions/plan-state";
import type { Action } from "@sim/actions/types";
import { ActorIdSchema } from "@sim/actors";
import { formatTime } from "@sim/clock";
import { buildNames, type NameLookup } from "@sim/perception-text";
import { tick } from "@sim/scheduler";
import { scheduleNextThink } from "@sim/think-schedule";
import type { WorldState } from "@sim/world";
import { createStarterWorld } from "../shared/starter-world";
import { look, moveVillager } from "./dev-actions";
import { describeAction } from "./view";

// The viewer's state and what the buttons do. Pure, so the controls can be tested without a browser.

export interface ViewerState {
  readonly seed: number;
  readonly world: WorldState;
  readonly selected: NpcId | null;
  /** What the selected villager saw and heard the last time "look" was pressed. */
  readonly lastLook: string | null;
  /** A one-line message about the last action, or the reason it failed. */
  readonly notice: string | null;
}

export const DEFAULT_SEED = 42;

export function createViewerState(seed: number = DEFAULT_SEED): ViewerState {
  return { seed, world: createStarterWorld(seed), selected: null, lastLook: null, notice: null };
}

/** Ticked on an action button: add the step to the villager's plan instead of doing it now. */
const queue = z.boolean().optional();
const TargetSchema = z.union([idSchema("obj"), ActorIdSchema]);

/** Everything a button can ask for. Parsed with Zod because it arrives from the page as plain strings. */
export const ViewerActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("step"), minutes: z.coerce.number().int().positive() }),
  z.object({ type: z.literal("reset"), seed: z.coerce.number().int() }),
  z.object({ type: z.literal("select"), npc: idSchema("npc") }),
  z.object({ type: z.literal("look") }),
  z.object({
    type: z.literal("schedule"),
    reason: z.enum(["thought", "plan_finished", "spoken_to", "interrupted"]),
  }),
  z.object({ type: z.literal("clearPlan") }),
  z.object({ type: z.literal("teleport"), to: idSchema("loc") }),
  // The actions: each is performed now, or added to the plan if `queue` is set.
  z.object({ type: z.literal("walk"), to: idSchema("loc"), queue }),
  z.object({ type: z.literal("pickUp"), objectId: idSchema("obj"), queue }),
  z.object({
    type: z.literal("drop"),
    objectId: idSchema("obj"),
    into: idSchema("obj").optional(),
    queue,
  }),
  z.object({ type: z.literal("give"), objectId: idSchema("obj"), recipient: ActorIdSchema, queue }),
  z.object({
    type: z.literal("say"),
    text: z.string(),
    addressee: ActorIdSchema.optional(),
    queue,
  }),
  z.object({
    type: z.literal("use"),
    objectId: idSchema("obj"),
    target: TargetSchema.optional(),
    queue,
  }),
  z.object({
    type: z.literal("wait"),
    minutes: z.coerce.number().int().positive(),
    activity: z.string().optional(),
    queue,
  }),
]);

export type ViewerAction = z.infer<typeof ViewerActionSchema>;

/** The button actions that are real world actions. */
type ActionRequest = Extract<
  ViewerAction,
  { type: "walk" | "pickUp" | "drop" | "give" | "say" | "use" | "wait" }
>;

/** The world action a button stands for. Optional parts are left out, not set to undefined. */
function toAction(request: ActionRequest): Action {
  switch (request.type) {
    case "walk":
      return { type: "move_to", to: request.to };
    case "pickUp":
      return { type: "pick_up", objectId: request.objectId };
    case "drop":
      return {
        type: "drop",
        objectId: request.objectId,
        ...(request.into ? { into: request.into } : {}),
      };
    case "give":
      return { type: "give", objectId: request.objectId, to: request.recipient };
    case "say":
      return {
        type: "say",
        text: request.text,
        ...(request.addressee ? { to: request.addressee } : {}),
      };
    case "use":
      return {
        type: "use",
        objectId: request.objectId,
        ...(request.target ? { targetId: request.target } : {}),
      };
    case "wait":
      return {
        type: "wait",
        minutes: request.minutes,
        ...(request.activity?.trim() ? { activity: request.activity } : {}),
      };
  }
}

/** Applies one action and returns the new state. A failure becomes a notice; it never throws. */
export function applyAction(state: ViewerState, action: ViewerAction): ViewerState {
  try {
    return apply(state, action);
  } catch (error) {
    return { ...state, notice: error instanceof Error ? error.message : String(error) };
  }
}

/** What to tell the user after a real action worked. */
function success(
  request: ActionRequest,
  who: string,
  names: NameLookup,
  outcome: PerformOutcome,
  selected: NpcId,
): string {
  const thing = (id: ObjectId) => names.objects[id] ?? id;
  const first = outcome.events[0];
  switch (request.type) {
    case "walk": {
      const until = outcome.world.npcs[selected]?.busyUntil;
      const place = names.locations[request.to] ?? request.to;
      return until
        ? `${who} sets off for ${place}, arriving ${formatTime(until)}`
        : `${who} is now at ${place}`;
    }
    case "pickUp":
      return `${who} picks up ${thing(request.objectId)}`;
    case "drop":
      return `${who} puts down ${thing(request.objectId)}${request.into ? ` into ${thing(request.into)}` : ""}`;
    case "give":
      return `${who} gives ${thing(request.objectId)} to ${names.actors[request.recipient] ?? request.recipient}`;
    case "say":
      return `${who} spoke`;
    case "use":
      return `${who}: ${first?.type === "used" ? first.result : "done"}`;
    case "wait":
      return first?.type === "waited"
        ? `${who} waits ${first.minutes} min (${first.activity})`
        : `${who} waits`;
  }
}

function apply(state: ViewerState, action: ViewerAction): ViewerState {
  const { world, selected } = state;
  const names = buildNames(world, STARTER_NPCS);
  const nameOf = (id: NpcId) => names.actors[id] ?? id;

  if (action.type === "reset") return createViewerState(action.seed);
  if (action.type === "step") {
    // The page shows the invariant check itself, so a hand-broken world mustn't stop the clock.
    const next = tick(world, action.minutes, { checkInvariants: false });
    return { ...state, world: next, notice: `Time advanced ${action.minutes} min` };
  }
  if (action.type === "select") {
    if (!world.npcs[action.npc]) return { ...state, notice: `Unknown villager ${action.npc}` };
    return { ...state, selected: action.npc, lastLook: null, notice: null };
  }

  if (!selected) return { ...state, notice: "Select a villager first" };
  const who = nameOf(selected);

  switch (action.type) {
    case "look": {
      const result = look(world, selected, names);
      if (!result.ok) return { ...state, notice: result.error };
      return {
        ...state,
        world: result.value.world,
        lastLook: result.value.text,
        notice: `${who} looked around`,
      };
    }
    case "schedule":
      return {
        ...state,
        world: scheduleNextThink(world, selected, action.reason),
        notice: `${who}: next think scheduled (${action.reason})`,
      };
    case "clearPlan":
      return { ...state, world: setPlan(world, selected, []), notice: `${who}: plan cleared` };
    case "teleport": {
      const result = moveVillager(world, selected, action.to);
      if (!result.ok) return { ...state, notice: result.error };
      return { ...state, world: result.value, notice: `Dev edit: ${who} teleported` };
    }
    default:
      return doAction(state, action, who, names, selected);
  }
}

/** A real action: add it to the plan if `queue` is set, otherwise perform it now through the executor. */
function doAction(
  state: ViewerState,
  request: ActionRequest,
  who: string,
  names: NameLookup,
  selected: NpcId,
): ViewerState {
  const { world } = state;
  const step = toAction(request);

  if (request.queue) {
    const plan = world.npcs[selected]?.plan ?? [];
    const next = setPlan(world, selected, [...plan, step]);
    const kept = next.npcs[selected]?.plan.length ?? 0;
    return {
      ...state,
      world: next,
      notice:
        kept > plan.length
          ? `${who} planned step ${kept}: ${describeAction(step, names)}`
          : `${who}'s plan is full (${kept} steps)`,
    };
  }

  const outcome = performAction(world, selected, step);
  if (outcome.rejection) {
    return { ...state, world: outcome.world, notice: `${who}: ${outcome.rejection.message}` };
  }
  return {
    ...state,
    world: outcome.world,
    notice: success(request, who, names, outcome, selected),
  };
}
