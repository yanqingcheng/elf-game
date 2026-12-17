import * as base from './rules.mjs'
import { roundTiming } from '../music/timing.mjs'
import { BOARD, ahead, at, directions, obstruction } from './warehouse.mjs'

export { BOARD }
export const RULES_VERSION = `${base.RULES_VERSION}-dispatch-2`

const timing = roundTiming('short')
const lastBeat = timing.stocking.offsets.length + timing.shipping.offsets.length - 1
const turnaround = 2
const spareBeats = 2
const stops = ['Oslo', 'Paris']

export function createGame(seed) {
  return { ...base.createGame(seed), version: RULES_VERSION, nextSleigh: null }
}

export function playerView(state) {
  return { ...base.playerView(state), incomingSleigh: !!state.nextSleigh }
}

// Find one walk to a solid target, including a turn if needed and the use tap.
// Avoid the outlet even when empty, since the conveyor can refill it mid-trip.
function useAt(state, start, target) {
  if (!start) return null
  const queue = [start]
  for (const stop of queue) {
    for (const facing of Object.keys(directions)) {
      const next = ahead({ ...stop, facing })
      if (at(target)(next)) {
        return { ...stop, facing, beats: stop.beats + (stop.facing === facing ? 1 : 2) }
      }
      if (obstruction(state, next) || at(BOARD.outlet)(next) || queue.some(at(next))) continue
      queue.push({ ...next, facing, beats: stop.beats + 1 })
    }
  }
  return null
}

function nextSleigh(state) {
  const destination = stops[state.score - 1]
  if (!destination) return null
  const beat = state.beat + turnaround
  const lastGift = state.shipped.at(-1)
  const station = BOARD.stations.find(s => s.paper !== lastGift.paper)
  const available = state.gifts.filter(gift => {
    const pickup = useAt(state, { ...state.elf, beats: 0 }, gift)
    const wrapped = gift.paper === station.paper ? pickup : useAt(state, pickup, station)
    const load = useAt(state, wrapped, BOARD.bay)
    const unwrap = gift.paper && gift.paper !== station.paper ? 1 : 0
    return load && beat + load.beats + unwrap + spareBeats <= lastBeat
  })
  const gift = available.find(g => g.toy !== lastGift.toy) ?? available[0]
  if (!gift) return null
  return { beat, order: { destination, quantity: 1, toy: gift.toy, paper: station.paper } }
}

export function step(previous, beatIndex, intents = []) {
  const arrives = previous.nextSleigh?.beat === beatIndex
  const start = arrives ? { ...previous, order: previous.nextSleigh.order, nextSleigh: null } : previous
  const { state, events } = base.step(start, beatIndex, intents)
  if (arrives) events.unshift({ type: 'arrive' })
  if (state.score > previous.score) state.nextSleigh = nextSleigh(state)
  return { state, events }
}
