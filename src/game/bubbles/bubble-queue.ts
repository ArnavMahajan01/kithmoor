import type { GamePreferences } from "@bridge/game-preferences";
import type { NpcId } from "@shared/ids";
import { pageSeconds, paginate } from "./speech-text";

// What each villager's bubble shows (spec 247), so bubbles never stack. Lines wait in a queue: one queue per
// conversation, so its speakers' bubbles alternate in the order the lines were said, and one per villager for lines
// said outside a conversation. A queue shows its first line page by page, then the next. Speech replaces the thinking
// bubble while it shows. A queue keeps at most `MAX_WAITING` lines behind the one showing; older ones are dropped so
// bubbles don't fall far behind the conversation. A speaker can head several queues (a solo line, then a new
// conversation): their current line finishes first, and covered lines keep their full reading time.
// Times are real seconds (reading time, not game time).

export const MAX_WAITING = 3;

export type BubbleView =
  | { readonly kind: "thinking" }
  | {
      readonly kind: "speech";
      /** Runtime queue identity, including consecutive identical lines. */
      readonly line: number;
      readonly lines: readonly string[];
      /** 1-based page number, and how many pages the line has. */
      readonly page: number;
      readonly pages: number;
    };

export interface SpokenLine {
  readonly speaker: NpcId;
  readonly text: string;
  /** The conversation it was said in, or null. */
  readonly conversationId: string | null;
}

export interface BubbleQueue {
  clear(): void;
  /** Who is waiting on a model call now (the whole set). */
  setThinking(ids: Iterable<NpcId>): void;
  say(line: SpokenLine): void;
  /** Advances visible pages by real time. O(Q (1 + P)) for Q queues and P page changes in the update. */
  update(dtSeconds: number): void;
  /** What a villager's bubble shows now, or null. O(1). */
  view(id: NpcId): BubbleView | null;
  /** Whether a speech bubble is up over the villager (242 plays `talk`). O(1). */
  speaking(id: NpcId): boolean;
}

interface Item {
  readonly key: string;
  readonly order: number;
  readonly speaker: NpcId;
  readonly pages: readonly (readonly string[])[];
  page: number;
  left: number;
  elapsed: number;
  revealed: number;
}

const THINKING: BubbleView = { kind: "thinking" };

export function createBubbleQueue(
  preferences?: () => Pick<GamePreferences, "textSpeed" | "bubbleDuration">,
): BubbleQueue {
  function duration(page: readonly string[]): number {
    if (!preferences) return pageSeconds(page);
    const prefs = preferences();
    return Math.max(prefs.bubbleDuration, page.join("\n").length / prefs.textSpeed + 2);
  }
  const queues = new Map<string, Item[]>();
  const showing = new Map<NpcId, Item>();
  let thinking = new Set<NpcId>();
  let nextOrder = 0;

  /** Keep active lines until they finish, then choose the oldest waiting head for each free speaker. O(Q). */
  function refresh() {
    for (const [speaker, item] of showing)
      if (queues.get(item.key)?.[0] !== item) showing.delete(speaker);
    const waiting = new Map<NpcId, Item>();
    for (const queue of queues.values()) {
      const first = queue[0];
      if (!first || showing.has(first.speaker)) continue;
      const candidate = waiting.get(first.speaker);
      if (!candidate || first.order < candidate.order) waiting.set(first.speaker, first);
    }
    for (const [speaker, item] of waiting) showing.set(speaker, item);
  }

  return {
    clear() {
      queues.clear();
      showing.clear();
      thinking.clear();
      nextOrder = 0;
    },
    setThinking(ids) {
      thinking = new Set(ids);
    },
    say({ speaker, text, conversationId }) {
      const key = conversationId ?? `solo:${speaker}`;
      const queue = queues.get(key) ?? [];
      const pages = paginate(text);
      queue.push({
        speaker,
        pages,
        key,
        order: nextOrder++,
        page: 0,
        left: duration(pages[0] ?? []),
        elapsed: 0,
        revealed: 0,
      });
      // Drop the oldest waiting lines (never the one showing) beyond the limit.
      while (queue.length > MAX_WAITING + 1) queue.splice(1, 1);
      queues.set(key, queue);
      refresh();
    },
    update(dtSeconds) {
      let time = Math.max(0, dtSeconds);
      if (preferences)
        for (const item of showing.values())
          item.left = Math.max(0, duration(item.pages[item.page] ?? []) - item.elapsed);
      // Advance the active pages together to the next page boundary. A newly unblocked line only spends the
      // remainder of this frame, never the time it spent covered by another queue.
      while (time > 0 && showing.size > 0) {
        let spent = time;
        for (const item of showing.values()) spent = Math.min(spent, item.left);
        time -= spent;
        for (const item of showing.values()) {
          item.left -= spent;
          item.elapsed += spent;
          item.revealed += spent * (preferences?.().textSpeed ?? 0);
          if (item.left > 0) continue;
          if (item.page + 1 < item.pages.length) {
            item.page += 1;
            item.left = duration(item.pages[item.page] ?? []);
            item.elapsed = 0;
            item.revealed = 0;
          } else {
            const queue = queues.get(item.key)!;
            queue.shift();
            if (queue.length === 0) queues.delete(item.key);
          }
        }
        refresh();
      }
    },
    view(id) {
      const item = showing.get(id);
      if (item)
        return {
          kind: "speech",
          line: item.order,
          lines: preferences
            ? (item.pages[item.page] ?? [])
                .join("\n")
                .slice(0, Math.floor(item.revealed))
                .split("\n")
            : (item.pages[item.page] ?? []),
          page: item.page + 1,
          pages: item.pages.length,
        };
      return thinking.has(id) ? THINKING : null;
    },
    speaking(id) {
      return showing.has(id);
    },
  };
}
