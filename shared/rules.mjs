import { roundTiming } from '../music/timing.mjs'

export const RULES_VERSION = 1
export const BOARD = {
  width: 5, height: 6,
  bay: { x: 2, y: 0 },
  stations: [{ x: 1, y: 2, paper: 'red' }, { x: 3, y: 2, paper: 'blue' }],
  factory: { x: 2, y: 5 },
}

const timing = roundTiming('short')
const shippingBeat = timing.stocking.offsets.length
const totalBeats = shippingBeat + timing.shipping.offsets.length
const directions = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] }

// Mulberry32. Store the cursor in the snapshot so a replay can resume mid-round.
function choose(state, options) {
  let t = state.rng = (state.rng + 0x6D2B79F5) >>> 0
  t = Math.imul(t ^ t >>> 15, t | 1)
  t ^= t + Math.imul(t ^ t >>> 7, t | 61)
  const fraction = ((t ^ t >>> 14) >>> 0) / 2 ** 32
  return options[Math.floor(fraction * options.length)]
}

export function createGame(seed = 1) {
  const state = {
    version: RULES_VERSION, seed, rng: seed, beat: -1, phase: 'stocking', score: 0,
    elf: { x: 2, y: 4, facing: 'left', held: null },
    gifts: [], order: null,
  }
  const left = choose(state, ['train', 'bear'])
  state.gifts = [
    { id: 1, toy: left, paper: null, x: 1, y: 4 },
    { id: 2, toy: left === 'bear' ? 'train' : 'bear', paper: null, x: 3, y: 4 },
  ]
  state.order = {
    toy: choose(state, state.gifts).toy, paper: choose(state, ['blue', 'red']),
    quantity: 1, destination: 'London',
  }
  return state
}

function ahead({ x, y, facing }) {
  const [dx, dy] = directions[facing]
  return { x: x + dx, y: y + dy }
}

const at = point => item => point.x === item.x && point.y === item.y

function obstruction(state, square) {
  const { x, y } = square
  if (x < 0 || y < 0 || x >= BOARD.width || y >= BOARD.height) return 'wall'
  if (at(square)(BOARD.factory)) return 'factory'
  if (at(square)(BOARD.bay)) return 'bay'
  if (BOARD.stations.some(at(square))) return 'station'
  if (state.gifts.some(at(square))) return 'gift'
}

function visibleGift({ id, toy, paper }) {
  const box = { id, shape: 'box', paper }
  return paper ? box : { ...box, toy }
}

export function playerView({ phase, beat, score, elf, gifts, order }) {
  const distance = Math.abs(elf.x - BOARD.bay.x) + Math.abs(elf.y - BOARD.bay.y)
  return {
    phase, beat, score,
    elf: { ...elf, held: elf.held && visibleGift(elf.held) },
    target: ahead(elf),
    gifts: gifts.map(gift => ({ x: gift.x, y: gift.y, ...visibleGift(gift) })),
    sleigh: phase === 'shipping' && order
      ? { remaining: totalBeats - beat, order: distance === 1 ? { ...order } : null }
      : null,
    throwZone: [],
  }
}

const blocked = reason => ({ type: 'blocked', reason })

function use(state, target) {
  const { elf, gifts, order } = state
  const { held } = elf
  const tile = obstruction(state, target)
  if (!held) {
    if (tile !== 'gift') return blocked('empty')
    const [{ id, toy, paper }] = gifts.splice(gifts.findIndex(at(target)), 1)
    elf.held = { id, toy, paper }
    return { type: 'pickup' }
  }
  if (tile === 'station') {
    if (held.paper) return blocked('wrapped')
    held.paper = BOARD.stations.find(at(target)).paper
    return { type: 'wrap' }
  }
  if (tile === 'bay') {
    if (state.phase !== 'shipping' || !order || order.toy !== held.toy || order.paper !== held.paper) {
      return { type: 'reject' }
    }
    elf.held = null
    state.order = null
    state.score++
    return { type: 'deliver' }
  }
  if (tile) return blocked(tile)
  gifts.push({ ...held, ...target })
  elf.held = null
  return { type: 'place' }
}

function act(state, action) {
  const { elf } = state
  if (Object.hasOwn(directions, action)) {
    elf.facing = action
    const target = ahead(elf)
    const tile = obstruction(state, target)
    if (tile) return blocked(tile)
    Object.assign(elf, target)
    return { type: 'move' }
  }
  if (action === 'use') return use(state, ahead(elf))
  if (action === 'unwrap') {
    if (!elf.held?.paper) return blocked('bare')
    elf.held.paper = null
    return { type: 'unwrap' }
  }
  throw new RangeError('Unknown action: ' + action)
}

// The caller owns tap timing. Warning and count-in consume no playable beats.
export function step(previous, beatIndex, intents = []) {
  if (previous.phase === 'finished' || beatIndex <= previous.beat) {
    return { state: previous, events: [] }
  }
  if (beatIndex !== previous.beat + 1) throw new RangeError('Step every beat, including idle beats')
  const state = structuredClone(previous)
  const events = []
  state.beat = beatIndex
  if (beatIndex === shippingBeat) {
    state.phase = 'shipping'
    events.push({ type: 'phase', phase: state.phase }, { type: 'arrive' })
  }
  if (intents.length) events.push(act(state, intents[0].action))
  if (beatIndex === totalBeats - 1) {
    state.phase = 'finished'
    events.push({ type: 'phase', phase: state.phase })
  }
  return { state, events }
}
