# The Clock

Covers: specs 025, 026, 027. File: [src/sim/clock.ts](../../../src/sim/clock.ts). Tests: [clock.test.ts](../../../src/sim/clock.test.ts). Last updated: 2026-10-10.

## What it is for

Everything in the village happens at a time: a villager thinks at 06:30, a line of speech is said at 07:05, an action finishes at 09:40. The clock gives the world one agreed way to say "when". It is **game time**, not real time, so the simulation never looks at the computer's clock (which would make runs different every time).

## The data: `GameTime`

```ts
interface GameTime { day: number; minute: number }
```

- `day` starts at **1** (not 0).
- `minute` is the minute **within that day**, from **0 to 1439** (1440 minutes in a day). So 07:40 is `minute: 460` (7 × 60 + 40).

`{ day: 1, minute: 460 }` is "Day 1, 07:40".

## The functions

| Function | What it does | Example |
|---|---|---|
| `toTotalMinutes(time)` | Turns a time into one number: minutes since Day 1 00:00 | `{day: 2, minute: 0}` → `1440` |
| `fromTotalMinutes(total)` | The reverse | `1500` → `{day: 2, minute: 60}` |
| `advanceTime(time, minutes)` | A new time that many minutes later (never earlier) | Day 1 00:00 + 1500 min = Day 2 01:00 |
| `compareTime(a, b)` | Negative if `a` is earlier, 0 if equal, positive if later; good for sorting | |
| `formatTime(time)` | Text for people | `{day: 3, minute: 460}` → `"Day 3, 07:40"` |
| `timeOfDay(time)` | The part of the day | 07:40 → `"morning"` |
| `GameTimeSchema` | Zod check for a time that comes from outside (events, saves) | |

## The method: "everything becomes one number"

Adding minutes across midnight is awkward if you juggle day and minute separately. So each function converts to **total minutes**, does plain addition or subtraction, and converts back:

```ts
toTotalMinutes = (day - 1) * 1440 + minute
fromTotalMinutes: day = floor(total / 1440) + 1,  minute = total % 1440
advanceTime = fromTotalMinutes(toTotalMinutes(time) + minutes)
```

Because of this, rollover over midnight, over several days, and comparing two times all need no special cases. Day 1 23:59 + 1 minute is total `1439 + 1 = 1440`, which converts back to Day 2 00:00.

## Bad input

Impossible times (day 0, minute 1440, 2.5 minutes, negative amounts) throw a `RangeError` with a clear message. They are programmer mistakes, not normal events. See "Result versus throwing" in [01-core-ideas.md](01-core-ideas.md).

## Parts of the day

`timeOfDay` uses one list of start times, `TIME_OF_DAY_STARTS`, in one place:

| From | Part of day |
|---|---|
| 21:00 | night (continues past midnight until 05:00) |
| 05:00 | dawn |
| 07:00 | morning |
| 11:00 | midday |
| 13:00 | afternoon |
| 18:00 | evening |

It scans the six entries and takes the last one whose start is not after the given minute; before 05:00 nothing has started yet, so it is still `night`. Changing a boundary means editing that one list. The test checks every one of the 1440 minutes maps to exactly one part, in order.

## Who uses the clock

- `tick` ([scheduler.ts](../../../src/sim/scheduler.ts)) calls `advanceTime`.
- `perceive` ([perception.ts](../../../src/sim/perception.ts)) reports `timeOfDay`.
- Events carry a `time` checked by `GameTimeSchema`, and the event log compares times with `compareTime`.
- `renderPerception` and the viewer use `formatTime`.
