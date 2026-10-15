import type { ConversationId } from "@shared/ids";
import type { Action } from "./actions/types";
import { IDLE_ACTIVITY, type ActorId, type ActorState } from "./actors";
import type { GameTime } from "./clock";
import { GOALS_MAX, type NpcProfile } from "./npc-profile";

// The changing part of a villager. Plain data, so it can be saved and copied. How energy and hunger change over
// time is in needs.ts.

/** How many recent intents are remembered, so a villager stuck repeating one can be told so. */
export const RECENT_INTENTS_MAX = 3;

export const STAT_MIN = 0;
export const STAT_MAX = 100;

/** Where a villager starts. Energy 100 is fully rested; hunger 0 is full and 100 is starving. */
export const NPC_START = {
  energy: 80,
  hunger: 20,
  mood: "calm",
} as const;

export interface NpcState extends ActorState {
  /** 0–100. How rested they are; 100 is fully rested. */
  readonly energy: number;
  /** 0–100. How hungry they are; 0 is full. */
  readonly hunger: number;
  /** A word or short phrase, e.g. "calm" or "worried". */
  readonly mood: string;
  /** What they are trying to do now, in their own words. */
  readonly currentIntent: string | null;
  readonly lastThought: string | null;
  /** What they are trying to get done today, in their own words. At most `GOALS_MAX`. Changed only by reflection or the mystery. */
  readonly goals: readonly string[];
  /** Goals that must stay in `goals` whatever reflection decides, such as the mystery's. Empty until something pins one. */
  readonly pinnedGoals: readonly string[];
  /** One line on what they make of the player, refreshed each night by reflection. Empty until the first reflection. */
  readonly opinionOfPlayer: string;
  /** Their last few intents, oldest first, at most `RECENT_INTENTS_MAX`. Used to notice a loop. */
  readonly recentIntents: readonly string[];
  /**
   * The conversation they are in, or null. While in one they don't think or run a plan: the conversation's turns speak
   * for them (sim/conversation).
   */
  readonly inConversation: ConversationId | null;
  /** True while a model call for this villager is pending, so they are not asked twice. */
  readonly thinking: boolean;
  /** When the pending call started; null exactly when `thinking` is false. */
  readonly thinkingSince: GameTime | null;
  /** How many times a model failure has been covered by a fallback (see minds/decide/fallback.ts). */
  readonly fallbacks: number;
  /** Actions queued to run one after another (see actions/plan.ts). At most 5; empty when they have no plan. */
  readonly plan: readonly Action[];
  /** People whose arrival where this villager is should interrupt what they are doing. Empty for now. */
  readonly watchFor: readonly ActorId[];
  /** Number of the last event their perception has covered (`evt:12` is 12); 0 before any. Decides which speech is new. */
  readonly heardUpTo: number;
  readonly nextThinkAt: GameTime;
}

/** Keeps a stat within 0–100. Infinity clamps to the bound; NaN is a bug and throws. O(1). */
export function clampStat(value: number): number {
  if (Number.isNaN(value)) throw new RangeError("A stat can't be NaN");
  return Math.min(STAT_MAX, Math.max(STAT_MIN, value));
}

/** Returns a copy with energy set and clamped. O(1). */
export function withEnergy(state: NpcState, energy: number): NpcState {
  return { ...state, energy: clampStat(energy) };
}

/** Returns a copy with hunger set and clamped. O(1). */
export function withHunger(state: NpcState, hunger: number): NpcState {
  return { ...state, hunger: clampStat(hunger) };
}

/** A villager at home, idle, and due to think straight away. */
export function createNpcState(
  profile: Pick<NpcProfile, "id" | "homeId"> & Partial<Pick<NpcProfile, "startingGoals">>,
  time: GameTime,
): NpcState {
  return {
    id: profile.id,
    location: profile.homeId,
    activity: IDLE_ACTIVITY,
    busyUntil: null,
    pending: null,
    energy: NPC_START.energy,
    hunger: NPC_START.hunger,
    mood: NPC_START.mood,
    currentIntent: null,
    lastThought: null,
    goals: (profile.startingGoals ?? []).slice(0, GOALS_MAX),
    pinnedGoals: [],
    opinionOfPlayer: "",
    recentIntents: [],
    inConversation: null,
    thinking: false,
    thinkingSince: null,
    fallbacks: 0,
    plan: [],
    watchFor: [],
    heardUpTo: 0,
    nextThinkAt: time,
  };
}
