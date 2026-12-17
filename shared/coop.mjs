import * as base from './rules.mjs'
import * as full from './full.mjs'
import { ahead, at, directions } from './warehouse.mjs'

export const RULES_VERSION = base.RULES_VERSION + '-coop-1'
export const FULL_RULES_VERSION = full.RULES_VERSION + '-coop-1'
const shortStarts = [
  [2,4,'left'], [4,4,'left'], [0,4,'right'], [3,3,'down'],
  [1,3,'down'], [0,1,'right'], [4,1,'left'], [2,1,'down'],
]
const fullStarts = [
  [3,7,'left'], [5,7,'left'], [0,7,'up'], [6,7,'up'],
  [1,7,'right'], [4,6,'down'], [1,6,'left'], [5,6,'right'],
]
export const maxSeats = shortStarts.length

function rulesFor({ version }) {
  return version === FULL_RULES_VERSION || version === full.RULES_VERSION ? full : base
}

export function createGame(seed, seats, length = 'short') {
  if (length !== 'short' && length !== 'full') throw new RangeError('Choose short or full')
  const starts = length === 'full' ? fullStarts : shortStarts
  const state = length === 'full' ? full.createGame(seed) : base.createGame(seed)
  if (seats.length === 1) return state
  if (!seats.length || seats.length > maxSeats || new Set(seats).size !== seats.length) {
    throw new RangeError('Expected distinct seats')
  }
  delete state.elf
  state.version = length === 'full' ? FULL_RULES_VERSION : RULES_VERSION
  state.elves = seats.map((seat, i) => {
    const [x, y, facing] = starts[i]
    return { seat, x, y, facing, held: null }
  })
  return state
}

export function playerView(state, seat) {
  const rules = rulesFor(state)
  if (!state.elves) return rules.playerView(state)
  const elf = state.elves.find(e => e.seat === seat)
  if (!elf) return null
  return { ...rules.playerView({ ...state, elf }), elves: state.elves.map(base.visibleElf) }
}

export function step(previous, beat, intents = []) {
  return rulesFor(previous).step(previous, beat, intents, previous.elves ? resolve : undefined)
}

// Compare destinations before moving anyone. Once a step fails its origin
// stops being vacant, which can bounce the next elf in a whole line of elves.
function movement(state, actions, events, { obstruction }) {
  const moves = new Map()
  const bumped = new Set()
  for (const elf of state.elves) {
    const action = actions.get(elf.seat)
    if (!Object.hasOwn(directions, action)) continue
    elf.facing = action
    const to = ahead(elf)
    const reason = obstruction(state, to)
    if (reason) events.push({ type: 'blocked', seat: elf.seat, action, reason })
    else moves.set(elf, to)
  }
  for (const [elf, to] of moves) {
    for (const [other, dest] of moves) {
      if (elf === other) continue
      if (at(to)(dest) || (at(to)(other) && at(dest)(elf))) {
        bumped.add(elf)
        bumped.add(other)
      }
    }
  }
  let previous
  do {
    previous = bumped.size
    for (const [elf, to] of moves) {
      const occupant = state.elves.find(at(to))
      if (occupant && (!moves.has(occupant) || bumped.has(occupant))) {
        bumped.add(elf)
        bumped.add(occupant)
      }
    }
  } while (bumped.size > previous)
  for (const [elf, to] of moves) {
    if (bumped.has(elf)) continue
    Object.assign(elf, to)
    events.push({ type: 'move', seat: elf.seat })
  }
  return bumped
}

function spill(state, elf, events, { cells, canLand }) {
  if (!elf.held) return
  const distance = p => Math.abs(elf.x - p.x) + Math.abs(elf.y - p.y)
  const to = cells.toSorted((a,b) => distance(a) - distance(b)).find(p => canLand(state, p))
  if (!to) return
  state.gifts.push({ ...elf.held, ...to })
  elf.held = null
  events.push({ type: 'spill', seat: elf.seat, to: { ...to } })
}

function resolve(state, intents, act, level) {
  const events = []
  const actions = new Map()
  for (const { seat, action } of intents) if (!actions.has(seat)) actions.set(seat, action)
  const departed = state.elves.filter(e => actions.get(e.seat) === 'depart')
  state.elves = state.elves.filter(e => actions.get(e.seat) !== 'depart')
  for (const elf of departed) {
    spill(state, elf, events, level)
    if (elf.held) state.incoming.unshift({ beat: state.beat, gift: elf.held })
    events.push({ type: 'depart', seat: elf.seat })
  }
  const bumped = movement(state, actions, events, level)
  for (const elf of bumped) {
    events.push({ type: 'bump', seat: elf.seat })
    spill(state, elf, events, level)
  }
  // Rotate over the whole crew, independent of socket arrival order.
  const first = (state.seed + state.beat - 1 + state.elves.length) % state.elves.length
  for (let i = 0; i < state.elves.length; i++) {
    const elf = state.elves[(first + i) % state.elves.length]
    const action = actions.get(elf.seat)
    if (bumped.has(elf) || !action || Object.hasOwn(directions, action)) continue
    const event = act(state, action, elf)
    if (event.type === 'blocked') event.action = action
    events.push({ ...event, seat: elf.seat })
  }
  return events
}
