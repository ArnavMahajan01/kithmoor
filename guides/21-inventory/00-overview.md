# The satchel and item transfers

Covers: 280–285. Last updated: 2026-10-24.

The inventory uses the six-slot satchel from the existing preview: the same enamel panel, gem, slots, icons and fonts. Press I or click Inventory to toggle it; Escape closes it before opening the pause menu. Hover or focus a slot for the item name and description. Selecting an item shows its description and Drop button. Empty slots do nothing.

## From the world to the satchel

[Inventory](../../src/ui/inventory.tsx#Inventory) reads ownership from the snapshot, never from a local optimistic list. The worker's ready message now includes item descriptions and container flags alongside the existing names. [createSimFeed](../../src/ui/sim-feed.ts#createSimFeed) keeps that metadata in maps, forwards commands and listens for player rejection events. Rejection toasts use the sim's exact reason, not a guessed UI explanation.

The game gives the overlay a [WorldInteraction](../../src/bridge/world-interaction.ts) port. It exposes only target kind/id and interaction callbacks, with no Babylon objects. It wraps the existing [createPlayerInteraction](../../src/game/interaction/player-interaction.ts#createPlayerInteraction), so range and facing follow the same highlight rules used before inventory existed.

Interact (button, E, or the existing Space input) on a highlighted object sends pick_up. A successful command changes placement; the next snapshot adds its icon to the satchel. Drop sends drop without a container. The object renderer follows the resulting snapshot and shows it on the ground. The UI does not bypass busy, weight, capacity or presence checks.

## Giving and containers

G or Give reads the selected nearby villager and opens the six-slot picker. Clicking a held item sends give. If the target is no longer selected, the picker closes with a warning and sends nothing. The NPC's perception and reactions use the existing simulation and mind loop; this phase adds no scripted reaction.

Interacting with a container whose snapshot says open shows Pick up and Put…. Put opens the held-item picker and sends drop with into. The target is checked again at selection, and the sim checks whether the container is still open, present and has capacity. There is no container-content grid.

The picker intent is in [state.ts](../../src/ui/state.ts); held items remain simulation truth. A world change clears the panel and intent, and removes the old interaction subscription.

## Using an item

Select a held item and choose Use…. The shared modal offers Yourself, the currently highlighted object, and the named current location. Face an object before opening the chooser to use it as a target. The object option is disabled when none is highlighted. Cancel or Escape returns to the satchel without a command.

Self sends targetId player. An object sends its selected id after another reach check. Current location omits targetId, which is how the existing sim matches place tags, including water at the river. Ownership is checked again before submission. The sim still decides whether the item can do anything there.

The feed shows the player's used-event result text, narrated-event text when supplied, or the existing refusal message. There is no new player referee call: unsupported combinations fail through the existing rules. This resolves the spec's ambiguity under the author's go-ahead.

## Verification

[Inventory integration tests](../../src/ui/inventory.test.tsx) run the real worker host, client and sim: pickup/drop, rejection text, giving, stale targets, container placement and keyboard toggles. Browser checks cover the live empty satchel at desktop and narrow sizes. See the [verification record](../../context/progress/21-inventory-verification.md) for limits and counts.


## Dialogue integration (phase 22)

Dialogue now uses held-item slots for Give and adds Accept/Decline to NPC offers. Both still use simulation transfer checks. See [dialogue](../22-dialogue/00-overview.md).
