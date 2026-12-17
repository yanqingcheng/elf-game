# The Night Before Shipmas

A Codex Shipmas rhythm game about wrapping presents before the sleighs tell you what they want.
The first playable target is [one delivery in 24 seconds](SPEC.md#build-order).

## Pick up a strand

| Where | Current state | Next |
| --- | --- | --- |
| [Single player](single-player/) | In progress | Touch and keyboard play from start to restart, using local art and audio |
| [Shared rules](shared/) | [Winning run](shared/win.json), supply, throws and recovery in Node | Compare each beat on a room server |
| [Multiplayer](multiplayer/) | Separate strand | Two elves on the same fixture, then compare the replay on the room server |
| [Music](music/) | Short score and [beat offsets](music/timing.mjs) available | Audio clock and mix in `single-player/rhythm/` |

Run `node --test shared/rules.test.mjs single-player/rhythm/rhythm.test.mjs` with Node 22 from the repository root.
There is no install step. The test takes a bear, wraps it, waits for the
order and earns exactly one bell. The browser UI is still in progress.

## How the pieces meet

The browser and a future room call the same pure `step(state, beatIndex, intents)`
and get `{ state, events }` back. Call it for empty beats too. Use the seed, rules
version and accepted inputs to reproduce a run. Only a player view may reach
graphics and sound. It hides wrapped toys and distant requests.

The solo page owns its clock, local input, drawing and restart. Assets live
in `assets/`. The browser synthesises the score from source without the
ignored `music/out/` files. Start with a three-beat count. Warning and
count-in freeze play between beats 15 and 16. Room clocks, invitations, contested
actions and reconnection belong to the multiplayer strand. Keep solo independent
of that work. [The spec](SPEC.md) covers later work on the large warehouse,
full-length round, lobby and launch.
