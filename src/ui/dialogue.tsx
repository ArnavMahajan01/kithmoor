import { ReportLineButton } from "./report-line";
import { Modal } from "./components/modal";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import type { ConversationId } from "@shared/ids";
import type { SimFeed } from "./sim-feed";
import { Button } from "./components/button";
import { Chip } from "./components/chip";
import { Icon } from "./components/icon";
import { Panel } from "./components/panel";
import { Slot } from "./components/slot";
import { TextInput } from "./components/text-input";
import { iconFor } from "./item-icons";
import { useSimFeed, useSnapshot } from "./sim-context";
import { ui } from "./state";
import "./styles/dialogue.css";

export const DIALOGUE_CLOSE_MS = 3000;

/** The physical selection already enforces the agreed 1.5 m facing/range check. */
export function dialogueAction(feed: SimFeed, action: string): boolean {
  if (action === "Journal") {
    ui.toggle("journal");
    return true;
  }
  if (action !== "Talk") return false;
  const target = feed.interaction.value?.selected();
  if (target?.kind !== "npc") ui.toast("Face a villager within reach to talk.");
  else if (!feed.snapshot.peek()?.player.conversationId)
    feed.send({ type: "talk", to: target.targetId });
  return true;
}

export function Dialogue() {
  const feed = useSimFeed();
  const snapshot = useSnapshot();
  const session = snapshot?.dialogue;
  const [dismissed, dismiss] = useState<ConversationId | null>(null);
  const [draft, setDraft] = useState("");
  const [giving, setGiving] = useState(false);
  const [sending, setSending] = useState(false);
  const history = useRef<HTMLDivElement>(null);
  const lastSent = useRef("");
  const rejection = feed?.inputRejection?.value ?? 0;
  const visible = !!session && session.id !== dismissed;
  const busy = !!session?.pending || sending;

  useLayoutEffect(() => {
    if (rejection > 0) {
      setSending(false);
      setDraft(lastSent.current);
    }
  }, [feed, rejection]);

  function goodbye() {
    if (!session || !feed) return;
    feed.send({ type: "endConversation", conversationId: session.id });
    dismiss(session.id);
    setGiving(false);
    ui.close();
  }
  useLayoutEffect(() => {
    dismiss(null);
    setDraft("");
    setGiving(false);
    setSending(false);
  }, [feed]);
  useLayoutEffect(() => {
    setDraft("");
    setSending(false);
    setGiving(false);
  }, [session?.id]);
  useLayoutEffect(() => {
    setSending(false);
  }, [session?.turns.length, session?.pending, session?.ended]);
  useLayoutEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [session?.turns.length, session?.partial, session?.pending]);
  useLayoutEffect(() => {
    if (!visible) return undefined;
    ui.open("dialogue");
    ui.modalOpened(1);
    return () => {
      ui.modalOpened(-1);
      if (ui.openPanel.peek() === "dialogue") ui.close();
    };
  }, [visible, session?.id]);
  useLayoutEffect(() => {
    if (!visible || !session?.ended || session.offer || session.pending) return undefined;
    const timer = setTimeout(() => {
      dismiss(session.id);
      ui.close();
    }, DIALOGUE_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [visible, session?.id, session?.ended, session?.offer, session?.pending]);
  useLayoutEffect(() => {
    if (!visible) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || giving || ui.modalDepth.peek() > 1)
        return;
      event.preventDefault();
      event.stopPropagation();
      goodbye();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  });
  if (!feed || !session || !visible) return null;
  const name = feed.people.get(session.npcId) ?? "Villager";
  const blocked = busy || session.ended || !!session.offer;
  function send(text: string) {
    const line = text.trim();
    if (!line || line.length > 280 || blocked || !feed || !session) return;
    lastSent.current = line;
    setSending(true);
    setDraft("");
    feed.send({ type: "playerSay", conversationId: session.id, text: line });
  }
  return (
    <Panel
      variant="parchment"
      floating
      class="dialogue-panel"
      aria-label={`Conversation with ${name}`}
    >
      <header class="dialogue-heading">
        <span class="dialogue-portrait" aria-label={`${name} portrait placeholder`}>
          <Icon name="people" tone="ink" size="bar" />
        </span>
        <h2>{name}</h2>
        <Button onClick={() => setGiving(true)} disabled={blocked} icon="give">
          Give…
        </Button>
        <Button onClick={goodbye}>Goodbye</Button>
      </header>
      <div
        ref={history}
        class="dialogue-history"
        role="log"
        aria-live="polite"
        aria-label="Conversation history"
      >
        {session.turns.map((turn) => (
          <p
            key={turn.eventId}
            class={turn.speaker === "player" ? "dialogue-player" : "dialogue-npc"}
          >
            <strong>
              {turn.speaker === "player" ? "You" : (feed.people.get(turn.speaker) ?? name)}:{" "}
            </strong>
            {turn.text}
            {turn.speaker !== "player" && (
              <ReportLineButton
                line={{
                  generation: turn.generation ?? null,
                  text: turn.text,
                  npcId: turn.speaker,
                  eventId: turn.eventId,
                  time: turn.time,
                }}
              />
            )}
          </p>
        ))}
        {busy && (
          <p class="dialogue-npc" role="status">
            {session.partial || (
              <span class="dialogue-typing" aria-label={`${name} is thinking`}>
                …
              </span>
            )}
          </p>
        )}
      </div>
      {session.offer && (
        <div class="dialogue-offer" role="group" aria-label="Item offer">
          <span>
            {name} offers you {feed.things.get(session.offer.objectId)?.name ?? "an item"}.
          </span>
          <Button
            onClick={() =>
              feed.send({ type: "resolveOffer", conversationId: session.id, accept: true })
            }
          >
            Accept
          </Button>
          <Button
            onClick={() =>
              feed.send({ type: "resolveOffer", conversationId: session.id, accept: false })
            }
          >
            Decline
          </Button>
        </div>
      )}
      {session.ended && !session.offer && (
        <p role="status">
          {session.reason === "no_reply"
            ? `${name} couldn't reply. Try talking again.`
            : "The conversation has ended."}
        </p>
      )}
      <div class="dialogue-input">
        <TextInput
          value={draft}
          onInput={setDraft}
          onSubmit={send}
          label="What do you say?"
          placeholder="What do you say?"
          maxLength={280}
          disabled={blocked}
        />
        <span aria-label="Character count">{draft.length}/280</span>
        <Button onClick={() => send(draft)} disabled={blocked || !draft.trim()}>
          Send
        </Button>
      </div>
      {!blocked && (
        <div class="dialogue-suggestions" aria-label="Suggested replies">
          {session.options.map((line) => (
            <Chip key={line} variant="parchment" onClick={() => send(line)}>
              {line}
            </Chip>
          ))}
        </div>
      )}
      {giving && (
        <Modal open title={`Give to ${name}`} onClose={() => setGiving(false)}>
          <div class="inventory-slots">
            {snapshot?.player.inventory.map((id) => (
              <Slot
                key={id}
                label={feed.things.get(id)?.name ?? "Item"}
                icon={iconFor(id) ?? { name: "inventory" }}
                onClick={() => {
                  const target = feed.interaction.value?.selected();
                  if (target?.kind === "npc" && target.targetId === session.npcId)
                    feed.send({ type: "give", objectId: id, to: session.npcId });
                  else ui.toast("That villager is no longer within reach.", "warning");
                  setGiving(false);
                }}
              />
            ))}
          </div>
          {!snapshot?.player.inventory.length && <p>Your satchel is empty.</p>}
          <Button onClick={() => setGiving(false)}>Cancel</Button>
        </Modal>
      )}
    </Panel>
  );
}

/** Last twenty heard lines plus the minimal rumor destination; the full journal is phase 24. */
export function OverheardLog() {
  const feed = useSimFeed();
  const snapshot = useSnapshot();
  const [expanded, expand] = useState(false);

  useLayoutEffect(() => {
    ui.selectedRumor.value = null;
    expand(false);
  }, [feed]);
  if (!feed || !snapshot) return null;
  return (
    <>
      <Panel floating class="overheard-log" aria-label="Overheard speech">
        <Button onClick={() => expand(!expanded)} aria-expanded={expanded}>
          Overheard ({snapshot.overheard?.length ?? 0})
        </Button>
        {expanded && (
          <ol>
            {snapshot.overheard?.map((line) => (
              <li key={line.eventId}>
                {line.rumorId ? (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      ui.selectedRumor.value = line.rumorId;
                      ui.journalTab.value = "rumors";
                      ui.open("journal");
                    }}
                  >
                    {feed.people.get(line.speaker) ?? "Villager"}: {line.text}
                  </Button>
                ) : (
                  <span>
                    {feed.people.get(line.speaker) ?? "Villager"}: {line.text}
                  </span>
                )}
                {line.speaker !== "player" && (
                  <ReportLineButton
                    line={{
                      generation: line.generation ?? null,
                      text: line.text,
                      npcId: line.speaker,
                      eventId: line.eventId,
                      time: line.time,
                    }}
                  />
                )}
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </>
  );
}
