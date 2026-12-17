# The Night Before Shipmas

A Codex Shipmas rhythm game about wrapping presents before the sleighs tell you what they want.
Start with the [24-second tutorial](single-player/README.md), then play the full score in a bigger workshop.

Run `python3 -m http.server 8000 --bind 127.0.0.1` from this directory and open
[Play with Elf Lodge](http://127.0.0.1:8000/multiplayer/) or
[Play solo directly](http://127.0.0.1:8000/single-player/). There is no install or backend needed.

> **Post-event update:** The live Codex Shipmas multiplayer backend has been retired.
> The full game (including the walkable Elf Lodge, wardrobe, snow chimes, and both
> workshop levels) now runs entirely locally in your browser as a single-player experience.

## Pick up a strand

| Where | Current state | Next |
| --- | --- | --- |
| [Single player](single-player/) | Both levels playable offline after loading. [Tutorial replay](shared/dispatch.json) and [full replay](shared/full.json) | Check speaker sync and controls on a physical phone |
| [Shared rules](shared/) | Base replay, extra solo orders and co-op movement | Compare the [one-bell replay](shared/win.json) on the room server |
| [Multiplayer](multiplayer/) | [Co-op simulation](shared/coop.mjs) and [room plan](MULTIPLAYER.md) | Verify live handoffs, spills and reconnects on two devices |
| [Music](music/) | Short and full scores available | Playtest the short mix and [audio clock](single-player/rhythm/) |
| [Lodge](lobby/) | Separate [walkable rehearsal](http://127.0.0.1:8000/lobby/) | Connect to live rooms |

Run `node --test shared/*.test.mjs music/*.test.mjs single-player/*.test.mjs single-player/rhythm/*.test.mjs`
with Node 22 to check both solo replays, the shared simulation, music and timing.

## How the pieces meet

The browser and room simulation use the same pure `step(state, beatIndex, intents)` contract
and get `{ state, events }` back. Call it for empty beats too. Use the seed, rules
version and accepted inputs to reproduce a run. Only a player view may reach
graphics and sound. It hides wrapped toys and distant requests.

The solo page owns its clock, local input, drawing and restart. Assets live
in `assets/`. The browser synthesises the score from source without the
ignored `music/out/` files. Start with a three-beat count. Warning and
count-in freeze play after beat 15 in the tutorial or 95 in Level 2. Room clocks, invitations, contested
actions and reconnection belong to the multiplayer strand. Keep solo independent
of that work. [The spec](SPEC.md) covers the large warehouse, full-length round and launch.
