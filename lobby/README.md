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
the socket, matchmaking, room capacity, admission and results. The iframe
accepts messages only from its parent on that origin.

Pick **Tutorial** (24s) or **Level 2** (2m 21s), then tap **Join tutorial**
or **Join full shift**. A shift starts automatically once at least two elves
are in the same line and a room opens. Both lines show how many elves are
waiting. Leave the queue to switch. After a tutorial the lodge selects
Level 2, even at zero bells. Join it or choose the tutorial again.

- The iframe sends `lodge-ready`, `queue`, `unqueue`, `reconnect`, and changed
  `walk` poses at most once per 340 ms. Poses carry normalized `x`, `y`
  and cosmetic `look` from 0 to 2. Only `queue` carries the selected
  `length` (`short` or `full`).
- A parent `lodge` snapshot supplies `online`, `active`, `total` in line,
  one-based `position` (0 for idle), `waitMs`, `self`, and an `elves` array
  of visitor IDs and optional poses. `queues` gives both counts as
  `{ short, full }`. When queued, `length` identifies the player's line and
  `total`, `position` and `waitMs` refer to it. Without `queues` the lodge
  offers only the tutorial. An optional `result` has `round`, `length` and
  `bells`. The player sees one square, with only nearby sprites drawn in
  detail. Waiting and moving are independent.
- `playing` suspends the lodge and audio until a new snapshot arrives.
  `disconnected` offers a retry. Live mode never starts a simulated shift
  and ignores local priority flags.

The rehearsal exercises crowd placement and turnover on one client. See the
co-op service's [audience exercise](../multiplayer/test/audience.mjs) for a
separate check with independent sockets. [Illustration sources](art/README.md)
cover the square, wardrobe and walk cycles.
