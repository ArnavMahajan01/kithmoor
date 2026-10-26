import type { GameFlowActions } from "@bridge/game-flow";
import { signal, type Signal } from "@preact/signals";
import type { NpcId, ObjectId, RumorId } from "@shared/ids";

// UI state (spec 263): what the overlay itself needs to remember, as signals. Never game truth: the sim's world comes
// in as snapshots (sim-feed.ts), and the player's actions leave as commands. A component that reads `.value` in its
// render re-renders when the signal changes.

/** The panels the overlay can open. One is open at a time; the HUD is always there and is not a panel. */
export const PANELS = [
  "inventory",
  "journal",
  "inspector",
  "dialogue",
  "menu",
  "settings",
] as const;
export type PanelId = (typeof PANELS)[number];

export type ToastKind = "info" | "clue" | "rumor" | "warning";

export interface Toast {
  /** A counter local to the UI (never a sim id). */
  readonly id: number;
  readonly kind: ToastKind;
  readonly message: string;
}

/** A toast stays 4 seconds; at most 3 show at once and later ones wait their turn. */
export const TOAST_MS = 4000;
export const MAX_VISIBLE_TOASTS = 3;

export type InventoryRequest =
  | { kind: "use"; objectId: ObjectId }
  | { kind: "give"; targetId: NpcId }
  | { kind: "put" | "container"; targetId: ObjectId }
  | null;

export type InspectorAccess = "always" | "item" | "off";

export type JournalTab = "clues" | "rumors" | "people" | "places" | "notes" | "accuse";

export interface UiStore {
  readonly titleVisible: Signal<boolean>;
  readonly sleeping: Signal<boolean>;
  readonly dayCard: Signal<number | null>;
  readonly arrivalIntro: Signal<string | null>;
  readonly newGameOpen: Signal<boolean>;
  readonly titleError: Signal<string | null>;
  readonly worldRevision: Signal<number>;
  readonly gameActions: Signal<GameFlowActions | null>;
  readonly journalUnread: Signal<boolean>;
  readonly journalTab: Signal<JournalTab>;
  readonly selectedRumor: Signal<RumorId | null>;
  readonly inspectorAccess: Signal<InspectorAccess>;
  readonly inventoryRequest: Signal<InventoryRequest>;
  /** The open panel, or null when none is. */
  readonly openPanel: Signal<PanelId | null>;
  /** The villager the player has picked (for the inspector and dialogue), or null. */
  readonly selectedNpc: Signal<NpcId | null>;
  /** True while a text field has focus: game keys (WASD, E) must not move the player. */
  readonly focusInText: Signal<boolean>;
  /** How many modals are open. While one is, game keys must not move the player either. */
  readonly modalDepth: Signal<number>;
  /** Toasts on screen, oldest first (at most `MAX_VISIBLE_TOASTS`). */
  readonly toasts: Signal<readonly Toast[]>;
  /** Text size multiplier, 0.9 to 1.4 (the settings panel sets it; spec 262c's `--ui-scale` reads it). */
  readonly textScale: Signal<number>;
  /** The player's reduced-motion setting; the OS preference counts as well (see `prefersReducedMotion`). */
  readonly reducedMotion: Signal<boolean>;
  open(panel: PanelId): void;
  close(): void;
  /** Opens the panel, or closes it if it is already the open one. */
  toggle(panel: PanelId): void;
  selectNpc(npc: NpcId | null): void;
  setFocusInText(focused: boolean): void;
  /** A modal opened (+1) or closed (-1). */
  modalOpened(delta: 1 | -1): void;
  /** Game keys must stay with the overlay: a text field has focus or a modal is open. */
  inputBlocked(): boolean;
  /** Adds a toast; returns its id. Over the limit it waits, and shows when one is dismissed. */
  toast(message: string, kind?: ToastKind): number;
  dismissToast(id: number): void;
  /** Back to the start (tests, and a new game). */
  reset(): void;
}

/** Text scale limits from ui-context.md (Typography: 90%–140%). */
export const TEXT_SCALE_MIN = 0.9;
export const TEXT_SCALE_MAX = 1.4;

export function createUiStore(): UiStore {
  const titleVisible = signal(false);
  const sleeping = signal(false),
    dayCard = signal<number | null>(null);
  const arrivalIntro = signal<string | null>(null);
  const newGameOpen = signal(false);
  const titleError = signal<string | null>(null);
  const worldRevision = signal(0);
  const gameActions = signal<GameFlowActions | null>(null);
  const journalUnread = signal(false);
  const journalTab = signal<JournalTab>("clues");
  const selectedRumor = signal<RumorId | null>(null);
  const inspectorAccess = signal<InspectorAccess>("always");
  const inventoryRequest = signal<InventoryRequest>(null);
  const openPanel = signal<PanelId | null>(null);
  const selectedNpc = signal<NpcId | null>(null);
  const focusInText = signal(false);
  const modalDepth = signal(0);
  const toasts = signal<readonly Toast[]>([]);
  const textScale = signal(1);
  const reducedMotion = signal(false);
  /** Toasts past the visible limit, oldest first. */
  let waiting: Toast[] = [];
  let nextToast = 1;

  function show(next: Toast): void {
    toasts.value = [...toasts.value, next];
  }

  return {
    titleVisible,
    sleeping,
    dayCard,
    arrivalIntro,
    newGameOpen,
    titleError,
    worldRevision,
    gameActions,
    journalUnread,
    journalTab,
    selectedRumor,
    inspectorAccess,
    inventoryRequest,
    openPanel,
    selectedNpc,
    focusInText,
    modalDepth,
    toasts,
    textScale,
    reducedMotion,
    open: (panel) => {
      if (panel === "journal") journalUnread.value = false;
      openPanel.value = panel;
    },
    close: () => {
      openPanel.value = null;
    },
    toggle: (panel) => {
      if (panel === "journal") journalUnread.value = false;
      openPanel.value = openPanel.value === panel ? null : panel;
    },
    selectNpc: (npc) => {
      selectedNpc.value = npc;
    },
    setFocusInText: (focused) => {
      focusInText.value = focused;
    },
    modalOpened: (delta) => {
      modalDepth.value = Math.max(0, modalDepth.value + delta);
    },
    inputBlocked: () => sleeping.value || focusInText.value || modalDepth.value > 0,
    toast(message, kind = "info") {
      const next: Toast = { id: nextToast++, kind, message };
      if (toasts.value.length < MAX_VISIBLE_TOASTS) show(next);
      else waiting.push(next);
      return next.id;
    },
    dismissToast(id) {
      waiting = waiting.filter((toast) => toast.id !== id);
      const remaining = toasts.value.filter((toast) => toast.id !== id);
      if (remaining.length === toasts.value.length) return;
      const promoted = waiting.shift();
      toasts.value = promoted ? [...remaining, promoted] : remaining;
    },
    reset() {
      titleVisible.value = false;
      sleeping.value = false;
      dayCard.value = null;
      arrivalIntro.value = null;
      newGameOpen.value = false;
      titleError.value = null;
      worldRevision.value++;
      gameActions.value = null;
      journalUnread.value = false;
      journalTab.value = "clues";
      selectedRumor.value = null;
      inspectorAccess.value = "always";
      inventoryRequest.value = null;
      openPanel.value = null;
      selectedNpc.value = null;
      focusInText.value = false;
      modalDepth.value = 0;
      toasts.value = [];
      textScale.value = 1;
      reducedMotion.value = false;
      waiting = [];
    },
  };
}

/** The overlay's one store. Components read it; the hosts (mount.tsx, the game, the preview page) write to it. */
export const ui: UiStore = createUiStore();

/** The player's setting or the OS preference. Reads `matchMedia` when there is one. */
export function prefersReducedMotion(store: UiStore = ui): boolean {
  if (store.reducedMotion.value) return true;
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Only the open picker intent; item ownership stays in the sim snapshot. */
export const inventoryRequest = ui.inventoryRequest;
