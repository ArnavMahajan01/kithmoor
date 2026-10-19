# 233 — Player Location Sync

- Spec: [233-player-zone-sync.md](../feature-specs/16-player-movement/233-player-zone-sync.md)
- Status: ✅ Done
- Date: 2026-10-19

## What was done

`createPlayerZoneSync` sends the spawn zone immediately, then requires 0.15 seconds in each new zone. Returning to the current zone or an unzoned path clears the candidate; unzoned paths retain the last location. The world sends checked `setPlayerLocation` commands through the sim client. The sim validates the destination, updates only the player, cancels pending simulated travel, ends a conversation left behind and emits zero-minute moved/arrived events. NPC movement rules are unchanged.

## Verified

`npm run check` passes (227 files, 2,032 tests), and `npm run build` passes. Sim tests cover any existing destination, unknown-place rejection, duplicate no-op, pending walk cancellation, conversation departure and invariants. Debounce tests cover flicker and gaps. The real worker-host test confirms updated player location in snapshots and the arrival event.
