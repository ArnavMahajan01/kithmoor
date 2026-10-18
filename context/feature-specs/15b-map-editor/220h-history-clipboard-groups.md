# 220h — History, Clipboard and Groups

Every change can be undone, copied and repeated.

## Implementation

1. A command system (`tools/editor/commands.ts`): every edit is a command with `do` and `undo`. Ctrl+Z / Ctrl+Shift+Z, and a history panel to jump back. One drag or one brush stroke is one entry.

2. Duplicate (Ctrl+D, then moving starts), copy and paste (also between layouts, through the clipboard), delete, and **array**: n copies along a direction with a spacing, for fence lines and tree rows.

3. Groups: Ctrl+G groups, Ctrl+Shift+G ungroups. A group moves, rotates and hides together and can be nested; double-click enters a group to edit one member.

4. History lives until the page is reloaded; saving does not clear it.

## Scope Limits

- no multi-user editing

## Check When Done

- undoing 200 random commands returns the starting layout exactly (property test with the seeded RNG)
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
