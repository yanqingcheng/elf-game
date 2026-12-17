# Elf Lodge

Start a static server at the **repository root** so the relative links to `assets/`
resolve. For example, run `python3 -m http.server 8000 --bind 127.0.0.1`.
Open [the crowded square](http://127.0.0.1:8000/lobby/?crowd=1) for a local rehearsal.
Run `node --test lobby/*.test.mjs` from the same directory.

## Explore

Click or tap the ground to walk, hold WASD or the arrow keys, or open the
little map and choose a destination. On the open map use the arrows, then
Enter to walk or Escape to cancel. The gold marker is you. The rectangle
shows what the camera sees. Other elves can pass through you.

Step across the five musical tiles south of the snowflake for a fanfare.
Ring the tree bell for Sugar Plum, start the toy train and
visit Mrs Claus for outfits. Finish a shift to unlock Snow Queen. The score
counts team bells earned on shifts. The first interaction starts the music.
The sound button mutes it. Clothes and bells are local to this browser.
Live and rehearsal saves are separate. Early mixed saves remain in the
rehearsal.

## Rehearse without a server connection

| Page | Local simulation |
| --- | --- |
| `/lobby/` | Two seats and short waits to try the handoff |
| `/lobby/?full=1` | Three rooms with eight seats each |
| `/lobby/?crowd=1` | 100 elves including you, 24 packing and 76 free to roam |

The large rehearsal starts one 24-second shift every eight seconds. Joining
at the back means place 76 on the first visit. Queueing is optional. You can
walk, change clothes or cancel while you wait. The menu can skip to your
turn, simulate a dropped connection or reserve one seat for a presenter.
Add `&demo=1` to a rehearsal URL to enable priority on entry. The reservation
takes effect only when you join the queue. Nobody gets requeued automatically
after their own turn. Only simulated visitors keep cycling.

## Co-op integration

The co-op page embeds `/lobby/index.html?live=1` on the same origin. It owns
the socket, matchmaking, room capacity, admission and results. At least two
elves must join the line to start a live shift. The iframe accepts messages
only from its parent on that origin.

Walk onto the green rug at the big door, tap the door or press **Join queue**
to sign up for one round of about three minutes. It starts
automatically when a room opens. The same crew plays the 24-second tutorial
and goes straight into the 2m 21s full shift. The lodge shows one team score
after both levels. Choose **Queue again** to play another round.

**Spectate** opens a public game with a one-second delay and follows that
crew into Level 2. You can join or leave the queue while watching. Admission
takes you straight to your own game. Back or Escape returns to the square.
The offline rehearsal has no live board to watch.

- The gateway advertises `spectate: true` on lodge snapshots when supported.
  The iframe opts in or out with `{type:'spectate', active:boolean}`. Only
  watching visitors receive `spectator` frames. These show the board, crew,
  phase and team bells without codes, seats, orders or the toys inside parcels.
- The iframe sends `lodge-ready`, `queue`, `unqueue`, `reconnect`, and changed
  `walk` poses at most once per 340 ms. Poses carry normalized `x`, `y`
  and cosmetic `look` from 0 to 2.
- A parent `lodge` snapshot supplies `online`, `active`, `total` in line,
  one-based `position` (0 for idle), `waitMs`, `self`, and an `elves` array
  of visitor IDs and optional poses. An optional `result` has `round` and
  `bells`. The player sees one square, with only nearby sprites drawn in
  detail. Waiting and moving are independent.
- `playing` suspends the lodge and audio until a new snapshot arrives.
  `disconnected` offers a retry. Live mode never starts a simulated shift
  and ignores local priority flags.

The rehearsal exercises crowd placement and turnover on one client. See the
co-op service's [audience exercise](../multiplayer/test/audience.mjs) for a
separate check with independent sockets. [Illustration sources](art/README.md)
cover the square, wardrobe and walk cycles.
