// Rough token counting, so prompts stay inside the model's context window without a tokenizer dependency.

const CHARACTERS_PER_TOKEN = 4;

/** About one token per four characters, rounded up. Good enough for budgeting; never exact. O(1). */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / CHARACTERS_PER_TOKEN);
}

export interface PromptBlock {
  /** Names the block in `dropped`, so a log can say what was cut. */
  readonly name: string;
  readonly text: string;
  /** Higher is more important. The lowest-priority block is dropped first. */
  readonly priority: number;
}

export interface FittedBlocks<B extends PromptBlock = PromptBlock> {
  /** The blocks that fit, in their original order. */
  readonly kept: readonly B[];
  /** Names of the blocks that were dropped, in the order they were dropped. */
  readonly dropped: readonly string[];
  /** Estimated tokens of `kept`. */
  readonly tokens: number;
}

/**
 * Keeps as many blocks as fit in `budget` tokens. While the total is too big, it drops the block with the lowest
 * priority; among equal priorities the one that comes later in the list goes first (earlier text is usually the
 * setup, later text the details). Whole blocks only, never half a block.
 *
 * Time O(B log B) for B blocks (one sort), space O(B). Dropping every block always fits, so the result always does.
 */
export function fitToBudget<B extends PromptBlock>(
  blocks: readonly B[],
  budget: number,
): FittedBlocks<B> {
  if (!Number.isFinite(budget) || budget < 0) {
    throw new RangeError(`Invalid token budget ${budget}: expected a number >= 0`);
  }

  const costs = blocks.map((block) => estimateTokens(block.text));
  let total = costs.reduce((sum, cost) => sum + cost, 0);

  const dropOrder = blocks
    .map((block, index) => ({ index, name: block.name, priority: block.priority }))
    .sort((a, b) => a.priority - b.priority || b.index - a.index);

  const droppedIndexes = new Set<number>();
  const dropped: string[] = [];
  for (const candidate of dropOrder) {
    if (total <= budget) break;
    total -= costs[candidate.index] ?? 0;
    droppedIndexes.add(candidate.index);
    dropped.push(candidate.name);
  }

  return {
    kept: blocks.filter((_, index) => !droppedIndexes.has(index)),
    dropped,
    tokens: total,
  };
}
