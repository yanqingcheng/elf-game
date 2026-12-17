import * as base from './rules.mjs'
import { createWarehouse } from './warehouse.mjs'
import { roundTiming } from '../music/timing.mjs'

export const RULES_VERSION = `${base.RULES_VERSION}-full-1`
const bays = [{ x: 1, y: 0 }, { x: 5, y: 0 }]
export const BOARD = {
  width: 7, height: 9, bays, bay: bays[0],
  stations: [
    { x: 1, y: 3, paper: 'red' }, { x: 5, y: 3, paper: 'blue' },
    { x: 2, y: 5, paper: 'green' }, { x: 4, y: 5, paper: 'gold' },
  ],
  factory: { x: 3, y: 8 },
  outlet: { x: 3, y: 7 },
  walls: [
    { x: 0, y: 0 }, { x: 6, y: 0 }, { x: 0, y: 2 }, { x: 6, y: 4 },
    { x: 0, y: 8 }, { x: 6, y: 8 },
  ],
}

const timing = roundTiming('full')
const shippingBeat = timing.stocking.offsets.length
const totalBeats = shippingBeat + timing.shipping.offsets.length
const level = { ...createWarehouse(BOARD, 5), shippingBeat, totalBeats }
export const { obstruction, canLand } = level

const toys = ['doll', 'train', 'bear', 'piano']
const stops = ['London', 'Oslo', 'Paris', 'Rome', 'Kyoto', 'Berlin', 'Dublin', 'Lima', 'Seoul', 'Prague']
const turnaround = 2
const spareBeats = 4

export function createGame(seed = 1) {
  const state = base.createState(seed, BOARD, RULES_VERSION)
  state.bay = { ...BOARD.bay }
  state.nextSleigh = null
  state.order = {
    toy: base.choose(state, toys), paper: base.choose(state, BOARD.stations).paper,
    quantity: 1, destination: stops[0],
  }

  // Each group of four supplies every toy once. A blocked outlet keeps its queue.
  const bag = []
  let id = 0
  function gift() {
    if (!bag.length) bag.push(...toys)
    const toy = base.choose(state, bag)
    bag.splice(bag.indexOf(toy), 1)
    return { id: ++id, toy, paper: null }
  }
  state.gifts = [[2, 7], [4, 7], [0, 6], [6, 6]].map(([x, y]) => ({ ...gift(), x, y }))
  for (let beat = 8; beat < totalBeats; beat += 16) state.incoming.push({ beat, gift: gift() })
  return state
}

export function playerView(state) {
  const view = base.playerView(state, level)
  if (view.sleigh) view.sleigh.bay = { ...state.bay }
  view.incomingSleigh = !!state.nextSleigh
  return view
}

// Budget the walk to read the next ticket, then a real pickup, optional
// correction and wrapping, and the return to the active bay. Idle through arrival.
function nextSleigh(state) {
  const beat = state.beat + turnaround
  const bay = bays[state.score % bays.length]
  const last = state.shipped.at(-1)
  const station = BOARD.stations[(BOARD.stations.findIndex(s => s.paper === last.paper) + 1) % BOARD.stations.length]
  function fits(gift, pickup) {
    const wrapped = gift.paper === station.paper ? pickup : level.useAt(state, pickup, station)
    const load = level.useAt(state, wrapped, bay)
    const unwrap = gift.paper && gift.paper !== station.paper ? 1 : 0
    return load && beat + load.beats + unwrap + spareBeats < totalBeats
  }
  // An elf already carrying a parcel can read and fill its own ticket. Only
  // empty hands can collect floor stock. Leftover parcels may all be overhead.
  const readers = (state.elves ?? [state.elf]).map(elf =>
    level.useAt(state, { ...elf, beats: 0 }, bay, true)).filter(Boolean)
  const free = readers.filter(elf => !elf.held)
  const choices = state.gifts.filter(gift =>
    free.some(elf => fits(gift, level.useAt(state, elf, gift))))
  for (const elf of readers) {
    if (elf.held && fits(elf.held, elf)) choices.push(elf.held)
  }
  if (!choices.length) return null
  const different = choices.filter(g => g.toy !== last.toy)
  const gift = base.choose({ rng: state.seed + state.score }, different.length ? different : choices)
  const destination = stops[state.score % stops.length]
  return { beat, bay: { ...bay }, order: { destination, quantity: 1, toy: gift.toy, paper: station.paper } }
}

export function step(previous, beatIndex, intents = [], resolve) {
  const next = previous.nextSleigh
  const arrives = next && next.beat === beatIndex
  const start = arrives ? { ...previous, order: next.order, bay: next.bay, nextSleigh: null } : previous
  const { state, events } = base.step(start, beatIndex, intents, resolve, level)
  if (arrives) events.unshift({ type: 'arrive' })
  for (const event of events) {
    if (event.type === 'arrive' || event.type === 'deliver') event.bay = { ...state.bay }
  }
  // A fast crew can empty the warehouse before the next conveyor release.
  const restocked = state.elves && !state.order && !state.nextSleigh &&
    events.some(event => event.type === 'supply')
  if (state.score > previous.score || restocked) state.nextSleigh = nextSleigh(state)
  return { state, events }
}
