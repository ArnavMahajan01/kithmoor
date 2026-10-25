/** A filter decision is separate from simulation truth and model-output schema validation. */
export interface FilterVerdict {
  readonly allowed: boolean;
  readonly category?: string;
  readonly replacement?: string;
}
export interface FilterContext {
  readonly direction: "input" | "output";
  readonly kind: "player" | "speech" | "thought";
  readonly npcId?: string;
  readonly signal?: AbortSignal | undefined;
}
export interface ContentFilter {
  readonly check: (text: string, context: FilterContext) => Promise<FilterVerdict>;
}
export interface FilterHit {
  readonly direction: "input" | "output";
  readonly category: string;
  readonly kind: "player" | "speech" | "thought";
  readonly npcId?: string;
}
export type FilterObserver = (hit: FilterHit) => void;
