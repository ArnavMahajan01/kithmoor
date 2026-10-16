# The Player in the Harness: Scripts and Typing

Covers: specs 191, 192. Files: [player-script.ts](../../tools/sim-cli/player-script.ts), [interactive.ts](../../tools/sim-cli/interactive.ts), [runner.ts](../../tools/sim-cli/runner.ts) (`applyCommand`), [player-ask-everyone.json](../../tools/fixtures/player-ask-everyone.json). Last updated: 2026-10-16.

## Three kinds of player

- **Nobody** (the default): the player stands in the square and the village goes on around them.
- **A script** (`--player-script <file>`): timed commands, carried out as if typed. The same script on the same seed with the offline brain gives the same run every time.
- **You** (`--interactive`): the run pauses on each full game hour and reads your commands.

Whichever it is, every command goes through the same front door as before ([player commands](../10-player-in-sim/01-commands-and-conversations.md)): `applyPlayerCommand`, so the world's rules apply and a refusal is recorded like anyone's. The harness adds only two things, in `applyCommand`:

- **`visit`**: walk to wherever that villager is right now (nothing if you are already there). The script doesn't have to know where people will be.
- **`say` in a conversation**: a line in it (`playerSay`), and the villager answers straight away at player priority (`replyToPlayer`). A `say` outside a conversation is said aloud to whoever is there.

## Scripts

A script is a JSON list of `{ at, cmd }`:

```json
[
  { "at": "Daily 06:00", "cmd": { "type": "move_to", "to": "loc:well" } },
  { "at": "Daily 07:30", "cmd": { "type": "visit", "npc": "npc:mara" } },
  { "at": "Daily 08:10", "cmd": { "type": "talk", "to": "npc:mara" } },
  { "at": "Daily 08:11", "cmd": { "type": "say", "text": "What do you know about the missing relic?" } },
  { "at": "Day 5 20:00", "cmd": { "type": "accuse", "npc": "npc:mara", "factIds": [] } }
]
```

`at` is `Day N HH:MM`, or `Daily HH:MM` for every day of the run. `cmd` is any player command (the seven actions, `talk`, `accuse`) or `visit`. A bad entry is refused before the run starts, with the line that is wrong. There is **no branching**: each command runs at its time whatever happened before. If Tom has wandered off, "talk to Tom" is refused, as it would be for a person.

`scheduleScript` turns the script into the commands due over the run, in time order (ties in script order), and the loop stops at each one's minute, so a command at 08:11 happens at 08:11, not at the next 10-minute mark.

### The ask-everyone fixture

[player-ask-everyone.json](../../tools/fixtures/player-ask-everyone.json) is the player the batch and the gate use. Every day it waits at the well from dawn (where the director's reveal happens, if it comes); twice a day it visits Mara, Tom and Elda in turn and asks two questions about the relic; and at 20:00 it accuses Mara. A villager who is busy (in the middle of a wait, a walk, or a conversation) can't be talked to, so after each visit it tries to start the conversation every 10 minutes for most of an hour, each try with its own two questions; once one works, the later tries are refused (the player is already talking) and their questions go into the same conversation. Accusing every evening is how a script without branching solves the mystery as soon as it can: until the player holds all four facts the verdict is `suspected`, which ends nothing, and the first evening they do, it is `solved`. That day is the report's `solvedByScriptDay`.

## Interactive mode

```bash
npm run sim:ollama -- --interactive --days 5      # a real model; or --brain mock to try it offline
```

At each full hour the run shows where you are and waits:

```
Day 1, 09:00 · you are at The River
  here: Tom
  you see: fishing rod
  you carry: nothing
Day 1, 09:00 > talk tom
Day 1, 09:00 > say What did you see last night?
  Tom said to the newcomer: "Someone carried a lantern near the old well at midnight."
```

| Typed | Does |
|---|---|
| `go <place>` | walk there (`go riv`, `go the well`) |
| `talk <villager>` | start a conversation (`talk to tom`) |
| `say <words>` | speak; in a conversation, they answer |
| `give <thing> <who>`, `take <thing>`, `drop <thing>` | the object actions |
| `accuse <villager>` | judged at once; a final verdict ends the run |
| `look`, `journal` | where you are and who's there; your clues, rumours and progress |
| `wait <minutes>` | carry on, with no pause until that long has passed |
| (enter) | carry on to the next hour |
| `quit` | end the run (the report is still written) |

Names match loosely: exactly, then by the start of the name or the id, then anywhere in it, ignoring "the". The parser (`parseLine`) is pure; the pause (`interactivePause`) reads lines through a `ReadLine`, so typed or piped lines are kept, not lost, and the end of the input quits. Your commands are written to `player.json` with the minute they ran, so an interactive game can be replayed like any other.
