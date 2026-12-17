# The Crunch Time Before Christmas

A rhythm game about wrapping presents before the sleighs tell you what they want.
The first playable target is [one delivery in 24 seconds](SPEC.md#build-order).

## Pick up a strand

| Where | Current state | Next |
| --- | --- | --- |
| [Single player](single-player/) | Planned | Touch and keyboard play from start to restart, using local art and audio |
| [Shared rules](shared/) | Planned | Seeded board, one beat at a time, plus a winning replay |
| [Multiplayer](multiplayer/) | Separate strand | Two elves on the same fixture, then compare the replay on the room server |
| [Music](music/) | Short score and [beat offsets](music/timing.mjs) available | Wire the three parts into solo play |

## How the pieces meet

The browser and a future room call the same pure `step(state, beatIndex, intents)`
and get `{ state, events }` back. Call it for empty beats too. Use the seed, rules
version and accepted inputs to reproduce a run. Only a player view may reach
graphics and sound. It hides wrapped toys and distant requests.

The solo page owns its clock, local input, drawing and restart. Warning and
count-in freeze play between beats 15 and 16. Room clocks, invitations, contested
actions and reconnection belong to the multiplayer strand. Keep solo independent
of that work. [The spec](SPEC.md) covers future rounds and release checks.
