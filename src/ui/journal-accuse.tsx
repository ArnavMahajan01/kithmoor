import { useState } from "preact/hooks";
import type { FactId, NpcId } from "@shared/ids";
import type { JournalView } from "@bridge/journal-view";
import { Button } from "./components/button";
import { useSimFeed } from "./sim-context";

/** Select evidence and request review; the existing sim alone judges the accusation. */
export function AccuseTab({
  journal,
  onReview,
  draft,
}: {
  journal: JournalView | null;
  draft: { npc: NpcId; factIds: FactId[] } | null;
  onReview: (value: { npc: NpcId; factIds: FactId[] }) => void;
}) {
  const feed = useSimFeed();
  const [npc, setNpc] = useState<NpcId | null>(draft?.npc ?? null),
    [facts, setFacts] = useState<ReadonlySet<FactId>>(new Set(draft?.factIds ?? []));
  const result = journal?.lastAccusation;
  if (!feed) return null;
  return (
    <>
      <h3>Make your case</h3>
      <label>
        Accused villager
        <select
          aria-label="Accused villager"
          value={npc ?? ""}
          onChange={(event) =>
            setNpc(event.currentTarget.value ? (event.currentTarget.value as NpcId) : null)
          }
        >
          <option value="">Choose a villager</option>
          {[...feed.people].map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend>Supporting clues</legend>
        {journal?.clueDetails.map((clue) => (
          <label key={clue.factId}>
            <input
              type="checkbox"
              checked={facts.has(clue.factId)}
              onChange={(event) => {
                const checked = event.currentTarget.checked;
                setFacts((previous) => {
                  const next = new Set(previous);
                  if (checked) next.add(clue.factId);
                  else next.delete(clue.factId);
                  return next;
                });
              }}
            />
            {clue.statement}
          </label>
        ))}
      </fieldset>
      <Button
        disabled={!npc || !journal?.canAccuse}
        onClick={() => {
          if (npc) onReview({ npc, factIds: [...facts] });
        }}
      >
        Review accusation
      </Button>
      {!journal?.canAccuse && <p>No open mystery to accuse someone in.</p>}
      {result && (
        <p role="status">
          {result === "suspected"
            ? "Suspected: you need more evidence. The investigation remains open."
            : result === "solved"
              ? "The mystery is solved."
              : result === "wrong"
                ? "The accusation was wrong. This run has ended."
                : "There is no active mystery."}
        </p>
      )}
    </>
  );
}
