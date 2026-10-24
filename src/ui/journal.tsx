import type { NpcId, FactId } from "@shared/ids";
import { AccuseTab } from "./journal-accuse";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { TextInput } from "./components/text-input";
import { Icon } from "./components/icon";
import { Button } from "./components/button";
import { Modal } from "./components/modal";
import { Tabs } from "./components/tabs";
import { useSimFeed, useSnapshot } from "./sim-context";
import { ui, type JournalTab } from "./state";
import { useJournal } from "./use-journal";
import "./styles/journal.css";
const TABS = [
  { id: "clues", label: "Clues" },
  { id: "rumors", label: "Rumors" },
  { id: "people", label: "People" },
  { id: "places", label: "Places" },
  { id: "notes", label: "Notes" },
  { id: "accuse", label: "Accuse" },
] as const;
/** Parchment book over the live world. Existing heard-rumor navigation is retained. */
export function Journal() {
  const feed = useSimFeed(),
    snapshot = useSnapshot();
  const [note, setNote] = useState("");
  const [confirmation, setConfirmation] = useState<{ npc: NpcId; factIds: FactId[] } | null>(null);
  const [accuseDraft, setAccuseDraft] = useState<{ npc: NpcId; factIds: FactId[] } | null>(null);
  const confirmationPanel = useRef<HTMLDivElement>(null);
  const revision = ui.worldRevision.value;
  const open = ui.openPanel.value === "journal";
  const journal = useJournal(feed, open);
  useLayoutEffect(() => {
    if (!open) setConfirmation(null);
  }, [open]);
  useLayoutEffect(() => {
    setNote("");
    setConfirmation(null);
    setAccuseDraft(null);
  }, [feed, revision]);
  useLayoutEffect(() => {
    if (confirmation)
      confirmationPanel.current?.querySelector<HTMLButtonElement>("button")?.focus();
  }, [confirmation]);
  if (!feed || !open) return null;
  const rumors =
    journal?.rumorDetails ??
    (snapshot?.journalRumors ?? []).map((entry) => ({ ...entry, disproved: false }));
  const rumor = rumors.find((entry) => entry.id === ui.selectedRumor.value);
  return (
    <Modal
      open
      title={confirmation ? "Confirm accusation" : "Journal"}
      variant="parchment"
      onClose={() => (confirmation ? setConfirmation(null) : ui.close())}
      class="journal-book"
    >
      {confirmation ? (
        <div ref={confirmationPanel}>
          <p>
            Accuse {feed.people.get(confirmation.npc) ?? "this villager"}? A final accusation ends
            this run. If the result is only suspected, the investigation remains open.
          </p>
          <Button onClick={() => setConfirmation(null)}>Keep investigating</Button>
          <Button
            variant="primary"
            onClick={() => {
              feed.send({ type: "accuse", npc: confirmation.npc, factIds: confirmation.factIds });
              setConfirmation(null);
            }}
          >
            Confirm accusation
          </Button>
        </div>
      ) : (
        <Tabs
          label="Journal sections"
          variant="parchment"
          tabs={TABS}
          value={ui.journalTab.value}
          onChange={(id) => {
            ui.journalTab.value = id as JournalTab;
          }}
        >
          {ui.journalTab.value === "clues" ? (
            <>
              <h3>Verified clues</h3>
              {journal?.clueDetails.length ? (
                <ul>
                  {journal.clueDetails.map((clue) => (
                    <li key={clue.factId} class="journal-clue">
                      <Icon name="verified" tone="ink" />
                      <strong>Verified</strong>
                      <p>{clue.statement}</p>
                      <small>
                        {clue.source === "witnessed"
                          ? "You witnessed this"
                          : clue.source === "seed"
                            ? "Known when you arrived"
                            : `${feed.people.get(clue.source) ?? "Someone"} told you`}
                        , Day {clue.time.day}
                      </small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>You have not recorded any verified clues yet.</p>
              )}
            </>
          ) : ui.journalTab.value === "rumors" ? (
            <>
              <p>Rumors are unverified things you have heard.</p>
              {rumor ? (
                <article>
                  <h3>{feed.people.get(rumor.source) ?? "Someone"} said</h3>
                  <p>{rumor.statement}</p>
                  <p class="journal-rumor">
                    <Icon name="rumor" tone="ink" />{" "}
                    {rumor.disproved
                      ? "Disproved by evidence you learned later"
                      : "Unverified rumor"}
                  </p>
                  <Button
                    onClick={() => {
                      ui.selectedRumor.value = null;
                    }}
                  >
                    All rumors
                  </Button>
                </article>
              ) : (
                <ul>
                  {rumors.map((entry) => (
                    <li key={entry.id}>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          ui.selectedRumor.value = entry.id;
                        }}
                      >
                        {entry.statement}
                      </Button>
                      <span class="journal-rumor">
                        <Icon name="rumor" tone="ink" />{" "}
                        {entry.disproved ? "Disproved" : "Unverified"}
                      </span>
                      <small>
                        {" "}
                        {feed.people.get(entry.source) ?? "Someone"} told you, Day {entry.time.day}
                      </small>
                    </li>
                  ))}
                </ul>
              )}
              {!rumors.length && <p>You have not recorded any rumors yet.</p>}
            </>
          ) : ui.journalTab.value === "people" ? (
            <>
              <h3>People you have met</h3>
              {journal?.people.length ? (
                journal.people.map((person) => (
                  <article key={person.id} class="journal-person">
                    <h4>
                      {person.name} · {person.role}
                    </h4>
                    <p>Usually seen near {person.usualPlace}</p>
                    {person.clues.map((text) => (
                      <p key={text}>
                        <Icon name="verified" tone="ink" /> Verified: {text}
                      </p>
                    ))}
                    {person.rumors.map((text) => (
                      <p key={text}>
                        <Icon name="rumor" tone="ink" /> Rumor: {text}
                      </p>
                    ))}
                  </article>
                ))
              ) : (
                <p>Talk to a villager to add them here.</p>
              )}
            </>
          ) : ui.journalTab.value === "places" ? (
            <>
              <h3>Places you have visited</h3>
              {journal?.places.map((place) => (
                <article key={place.id}>
                  <h4>{place.name}</h4>
                  <p>{place.description}</p>
                  {place.clues.map((text) => (
                    <p key={text}>
                      <Icon name="verified" tone="ink" /> {text}
                    </p>
                  ))}
                </article>
              ))}
            </>
          ) : ui.journalTab.value === "notes" ? (
            <>
              <h3>Your notes</h3>
              <p>Your notes are private and never sent to the model.</p>
              <ol>
                {journal?.notes.map((text, index) => (
                  <li key={index}>{text}</li>
                ))}
              </ol>
              <TextInput
                label="Write a journal note"
                multiline
                value={note}
                onInput={setNote}
                maxLength={500}
                disabled={(journal?.notes.length ?? 0) >= 50}
              />
              <p>
                {note.length}/500 · {journal?.notes.length ?? 0}/50 notes
              </p>
              <Button
                disabled={!note.trim() || (journal?.notes.length ?? 0) >= 50}
                onClick={() => {
                  feed.send({ type: "addNote", text: note.trim() });
                  setNote("");
                }}
              >
                Save note
              </Button>
            </>
          ) : ui.journalTab.value === "accuse" ? (
            <AccuseTab
              journal={journal}
              draft={accuseDraft}
              onReview={(value) => {
                setAccuseDraft(value);
                setConfirmation(value);
              }}
            />
          ) : (
            <p>
              {journal ? "This section is ready for journal entries." : "Opening your journal…"}
            </p>
          )}
        </Tabs>
      )}
    </Modal>
  );
}
