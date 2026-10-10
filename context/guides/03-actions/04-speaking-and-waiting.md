# Speaking and Waiting

Covers: specs 060, 061. Files: [say.ts](../../../src/sim/actions/say.ts), [wait.ts](../../../src/sim/actions/wait.ts). Tests: [say.test.ts](../../../src/sim/actions/say.test.ts), [wait.test.ts](../../../src/sim/actions/wait.test.ts). Last updated: 2026-10-10.

## Say (`execSay`)

`execSay(world, actorId, text, to?)` makes the actor speak out loud. It adds a `said` event at their place; **everyone at that place hears it the next time they look** (see [perception](../02-world-model/08-perception.md)), and nobody elsewhere does.

### It is always allowed

There is no `checkSay`. Nobody can stop an actor talking, so there are no preconditions. The one refusal is a line that is blank after trimming (`nothing_happens`), because an empty `said` event is not a valid event.

`to` records who the line is for (`toId` on the event); leaving it out addresses everyone present. Speaking to someone who isn't there is allowed, and only the people who are present hear it.

### The 280-character limit

`SAY_MAX_CHARS = 280`. The line is trimmed, then cut to at most 280 **characters**, using the helper `clipText` ([common.ts](../../../src/sim/actions/common.ts)):

- it counts whole characters, so a cut never splits an emoji in half;
- if the cut leaves a space dangling at the end, that is removed too (so a 280-character cut can come out as 279).

| Input | Result |
|---|---|
| `"   hello   "` | `"hello"` |
| 300 × `a` | 280 × `a` |
| exactly 280 | unchanged |
| 281 × `😀` | 280 × `😀` |

No content filtering happens here; that is the safety phase.

### Time, and speaking while busy

An actor who is **free** is busy for **1 minute** while they talk (their activity reads "talking", which others can see). An actor who is **already busy**, such as someone mid-walk, talks **without** changing what they are doing. This matters: if saying something overwrote the walk's busy time, a walker who spoke would stop walking. A test covers it.

## Wait (`execWait`)

`execWait(world, actorId, minutes, activity?)` does nothing for a while: the actor is busy for the minutes and their activity becomes the label (`"fishing"`, `"sleeping"`), which other villagers can see ("Tom (fishing)").

### Clamping

`WAIT_MINUTES = { min: 5, max: 240 }`. Whatever is asked is brought into that range, and the event records the minutes **actually used**.

| Asked | Used |
|---|---|
| 0, 1, 4, −10 | 5 |
| 5, 30, 120, 240 | unchanged |
| 241, 300, 10 000 | 240 |

Minutes that aren't a whole number (2.5, `NaN`) throw a `RangeError`: that is a bug in the caller, not a normal refusal.

### The label

The activity label is trimmed and cut to 60 characters (`ACTIVITY_MAX_CHARS`). With no label, or only spaces, it is `"waiting"`. The label is also on the `waited` event (`waited { minutes, activity }`).

### Finishing

Nothing is recorded as "pending" (there is nothing to do at the end except become free). `tick` frees the actor when their time is up and sets them back to "idle", the same as for any busy actor with nothing recorded ([walking guide](02-walking.md) explains the tick's role). While they wait, `dueThinkers` leaves them out.

A waiting actor can't start anything: `execWait` is refused with `busy` if they are already busy, and every other action except speaking is refused with `busy` while they wait.

## Why `wait` takes a label

A plan like "go fishing for half an hour" has two parts: what the villager is *doing* and how long. Passing the label to `wait` lets the world show it to anyone looking ("Tom (fishing)") and store it in the event, without a separate action for each activity.

## Try it

In the viewer: **Say** and **Wait** (minutes and a label) in the inspector. Demo section 12 shows a line heard by one villager and not another, a long line cut to 280, and waiting with its clamp.
