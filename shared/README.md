# Shared game rules

Solo and the future room can replay the same 24-second round in Node or the
browser. Run `node --test shared/rules.test.mjs` from the repo root. The
[winning run](win.json) takes a bear, wraps it in red, sees the order on beat
16 and earns one bell on beat 20. An omitted beat means idle.

## Calling the rules

```js
import { BOARD, createGame, playerView, step } from './shared/rules.mjs'

const start = createGame(1)
const { state, events } = step(start, 0, [{ action: 'use' }])
const view = playerView(state)
```

- Call `createGame(seed)` with an unsigned 32-bit integer for a fresh round.
  Record `RULES_VERSION`, seed and accepted intents as in the JSON fixture.
- Call `step` for every index from 0 through 47 using the
  [short beat offsets](../music/timing.mjs). Keep the state untouched through
  warning and count-in between 15 and 16. Beat 47 resolves before finishing.
  A repeated beat does nothing. A gap throws so a missed idle beat surfaces.
- The caller judges tap timing. Pass `[]` for idle, otherwise one intent.
  Actions are `up`, `right`, `down`, `left`, `use` (take, place, wrap or load)
  `throw` and `unwrap`. Solo takes the first action only. A blocked step still turns.
- Give graphics and sound only `BOARD`, `playerView(state)` and `events`.
  Coordinates start at the top left. The view gives `beat`, `phase`, `score`,
  `elf` (position, facing and held gift or null), `target` (possibly outside),
  floor `gifts` and `sleigh`. Bare gifts show `toy` (`bear` or `train`).
  Wrapped gifts expose just a numeric ID, shape and paper (`red` or `blue`).
  An active sleigh shows `remaining` beats and an `order` only while adjacent.
- Events use `type` for `phase` (with `phase`), `arrive`, `move`, `blocked`
  (with `reason`), `pickup`, `place`, `wrap`, `unwrap`, `reject`, `deliver`,
  `supply` and `throw` (with `from` and `to`).

## Short-board trials

Version 2 starts with two gifts on a five-by-six floor. Three more queue on
beats 8, 24 and 40. After each action the oldest due gift tries to enter.
The outlet, both stations, the bay and every box must stay reachable after
any arrival, throw or placement. Empty corners may temporarily close off.

Throws aim two to four squares ahead here. The proposed five to ten needs
a larger board. The view gives candidate squares in `throwZone`. A throw
chooses one by seed and lands in one beat. With no safe landing the elf
keeps the gift.

## Choose the replay for the caller

- [rules.mjs](rules.mjs) keeps the original [one-bell fixture](win.json)
  for comparing each beat with a single-seat room.
- [dispatch.mjs](dispatch.mjs) is the tutorial. Its
  [three-bell fixture](dispatch.json) uses the same controls and clock.
  The public `incomingSleigh` flag signals a two-beat gap after a delivery.
  The next order stays private until the new sleigh arrives and the elf is
  beside the bay. See [solo trials](../single-player/README.md#short-round-trials).
- [full.mjs](full.mjs) uses the same actions over 320 beats. Its
  [full replay](full.json) ships ten orders. One arch is active at a time.
  Use `view.sleigh.bay` to find it without revealing the order. Allow four
  spare beats for the route when deciding whether to send another sleigh.
- [coop.mjs](coop.mjs) adds seats, handoffs and collisions for the
  [room](../multiplayer/). Use `createGame(seed, roster, length)` with
  `'short'` (default, one bell) or `'full'` (Level 2). Record the returned
  `state.version`. A single seat follows the corresponding solo replay.
  Each intent has a `seat`. A crew's `blocked` event includes the attempted
  `action` so clients can distinguish a turn from a failed placement.
  Keep each `playerView(state, seat)` private to that seat.

The [Level 2 pair replay](coop-full.json) uses seed 1. Seat 0 wraps a bear
and places it on beat 11. Seat 1 picks it up on beat 13, sees the London
ticket on 96 and ships on 98. Seat 0 ships the blue doll at the other arch
on 119. The pair alternate deliveries through bell ten on beat 319. The
same 24 gifts serve every crew size. The next ticket can use floor stock
or a carried gift. An empty warehouse can resume when supply arrives.

Match the replay version to its module. Run `node --test shared/*.test.mjs`
to exercise all four.
