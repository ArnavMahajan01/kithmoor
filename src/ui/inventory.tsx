import { sleepAtInn } from "./sleep-at-inn";
import { useLayoutEffect, useState } from "preact/hooks";
import type { NpcId, ObjectId } from "@shared/ids";
import type { WorldTarget } from "@bridge/world-interaction";
import { Button } from "./components/button";
import { Modal } from "./components/modal";
import { Panel } from "./components/panel";
import { Slot } from "./components/slot";
import { Tooltip } from "./components/tooltip";
import { iconFor } from "./item-icons";
import { useSimFeed, useSnapshot } from "./sim-context";
import type { SimFeed } from "./sim-feed";
import { inventoryRequest, ui } from "./state";
import "./styles/inventory.css";

/** Existing world selection supplies physical range/facing; sim still validates every command. */
export function inventoryAction(feed: SimFeed, action: string): boolean {
  if (action === "Inventory") {
    inventoryRequest.value = null;
    ui.toggle("inventory");
    return true;
  }
  if (action === "Interact") {
    feed.interaction.value?.request();
    return true;
  }
  if (action === "Give") {
    const target = feed.interaction.value?.selected();
    if (target?.kind !== "npc") {
      ui.toast("Face a nearby villager to give an item.");
      return true;
    }
    inventoryRequest.value = { kind: "give", targetId: target.targetId };
    ui.open("inventory");
    return true;
  }
  return false;
}

function interact(feed: SimFeed, target: WorldTarget): void {
  if (ui.inputBlocked() || ui.openPanel.peek() !== null) return;
  if (target.kind !== "object") return; // Dialogue is phase 22.
  if (feed.things.get(target.targetId)?.sleepable) {
    void sleepAtInn(feed, target.targetId);
    return;
  }
  const object = feed.snapshot.peek()?.objects.find((item) => item.id === target.targetId);
  if (feed.things.get(target.targetId)?.container && object?.properties.open === true) {
    inventoryRequest.value = { kind: "container", targetId: target.targetId };
    ui.open("inventory");
  } else {
    feed.send({ type: "pick_up", objectId: target.targetId });
  }
}

export function Inventory() {
  const feed = useSimFeed();
  const snapshot = useSnapshot();
  const interaction = feed?.interaction.value;
  const [selected, select] = useState<ObjectId | null>(null);
  const request = inventoryRequest.value;

  useLayoutEffect(() => {
    ui.close();
    inventoryRequest.value = null;
    select(null);
  }, [feed]);
  useLayoutEffect(() => {
    if (!feed || !interaction) return undefined;
    return interaction.onInteract((target) => interact(feed, target));
  }, [feed, interaction]);
  useLayoutEffect(() => {
    if (ui.openPanel.value !== "inventory") select(null);
  }, [ui.openPanel.value]);

  if (!feed || !snapshot || ui.openPanel.value !== "inventory") return null;
  const close = () => {
    ui.close();
    inventoryRequest.value = null;
    select(null);
  };
  const item =
    selected && snapshot.player.inventory.includes(selected) ? feed.things.get(selected) : null;
  const targetName =
    request && request.kind !== "use"
      ? request.kind === "give"
        ? feed.people.get(request.targetId)
        : feed.things.get(request.targetId)?.name
      : null;

  /** Recheck physical selection when the picker commits, not just when it opens. */
  function transfer(objectId: ObjectId, kind: "give" | "put", targetId: NpcId | ObjectId) {
    const current = feed!.interaction.value?.selected();
    if (current?.targetId !== targetId) {
      ui.toast("That target is no longer within reach.", "warning");
      close();
      return;
    }
    if (kind === "give" && current.kind === "npc")
      feed!.send({ type: "give", objectId, to: current.targetId });
    else if (kind === "put" && current.kind === "object")
      feed!.send({ type: "drop", objectId, into: current.targetId });
    close();
  }

  if (request?.kind === "use")
    return (
      <UseItemTargets
        feed={feed}
        objectId={request.objectId}
        onClose={() => {
          inventoryRequest.value = null;
        }}
        onUsed={close}
      />
    );

  if (request?.kind === "container")
    return (
      <Modal open title={targetName ?? "Container"} onClose={close}>
        <div class="inventory-actions">
          <Button
            onClick={() => {
              const target = feed.interaction.value?.selected();
              if (target?.kind === "object" && target.targetId === request.targetId)
                feed.send({ type: "pick_up", objectId: target.targetId });
              else ui.toast("That target is no longer within reach.", "warning");
              close();
            }}
          >
            Pick up
          </Button>
          <Button
            onClick={() => {
              inventoryRequest.value = { kind: "put", targetId: request.targetId };
            }}
          >
            Put…
          </Button>
        </div>
      </Modal>
    );

  return (
    <Panel gem="player" floating class="inventory-panel" aria-label="Inventory">
      <header class="inventory-header">
        <h2>
          {request
            ? `${request.kind === "give" ? "Give to" : "Put into"} ${targetName ?? "target"}`
            : "Satchel"}
        </h2>
        <Button variant="ghost" icon="close" aria-label="Close inventory" onClick={close} />
      </header>
      <div class="inventory-slots">
        {Array.from({ length: 6 }, (_, index) => {
          const id = snapshot.player.inventory[index];
          const thing = id ? feed.things.get(id) : undefined;
          const name = thing?.name ?? (id ? "Unknown item" : "Empty slot");
          return (
            <Tooltip key={index} text={thing ? `${name} — ${thing.description ?? ""}` : name}>
              <Slot
                label={name}
                icon={id ? (iconFor(id) ?? { name: "inventory" }) : undefined}
                selected={!!id && id === selected}
                onClick={() => {
                  if (!id) return;
                  if (request?.kind === "give" || request?.kind === "put")
                    transfer(id, request.kind, request.targetId);
                  else select(id);
                }}
              />
            </Tooltip>
          );
        })}
      </div>
      <p>{snapshot.player.inventory.length} of 6</p>
      {item && (
        <div class="inventory-detail">
          <strong>{item.name}</strong>
          <p>{item.description}</p>
          <Button
            onClick={() => {
              inventoryRequest.value = { kind: "use", objectId: item.id };
            }}
          >
            Use…
          </Button>
          <Button
            onClick={() => {
              feed.send({ type: "drop", objectId: item.id });
              select(null);
            }}
          >
            Drop
          </Button>
        </div>
      )}
    </Panel>
  );
}

/** Pick a concrete target using the existing rule-only player command contract. */
function UseItemTargets({
  feed,
  objectId,
  onClose,
  onUsed,
}: {
  feed: SimFeed;
  objectId: ObjectId;
  onClose: () => void;
  onUsed: () => void;
}) {
  const snapshot = feed.snapshot.value;
  const target = feed.interaction.value?.selected();
  const objectTarget = target?.kind === "object" ? target : null;
  const item = feed.things.get(objectId);
  const place = snapshot ? feed.places.get(snapshot.player.location) : undefined;
  function use(targetId?: ObjectId | "player") {
    const latest = feed.snapshot.peek();
    if (!latest?.player.inventory.includes(objectId)) {
      ui.toast("You are no longer carrying that item.", "warning");
      onClose();
      return;
    }
    if (targetId && targetId !== "player") {
      const current = feed.interaction.value?.selected();
      if (current?.kind !== "object" || current.targetId !== targetId) {
        ui.toast("That target is no longer within reach.", "warning");
        onClose();
        return;
      }
    }
    // Omitting targetId means the current place in the sim, e.g. the river's water.
    feed.send({ type: "use", objectId, ...(targetId ? { targetId } : {}) });
    onUsed();
  }
  return (
    <Modal open title={`Use ${item?.name ?? "item"}`} onClose={onClose}>
      <div class="inventory-detail">
        <p>Choose a target.</p>
        <Button onClick={() => use("player")}>Yourself</Button>
        <Button disabled={!snapshot} onClick={() => use()}>
          Current location: {place ?? "here"}
        </Button>
        <Button
          disabled={!objectTarget}
          onClick={() => {
            if (objectTarget) use(objectTarget.targetId);
          }}
        >
          {objectTarget
            ? `Highlighted: ${feed.things.get(objectTarget.targetId)?.name ?? "object"}`
            : "No object highlighted"}
        </Button>
        <Button onClick={onClose}>Cancel</Button>
      </div>
    </Modal>
  );
}
