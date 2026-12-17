import { roundTiming } from '../music/timing.mjs'
import { BOARD, ahead, at, canLand, cells, directions, obstruction, throwZone } from './warehouse.mjs'

export { BOARD }
export const RULES_VERSION = 2

const timing = roundTiming('short')
const shippingBeat = timing.stocking.offsets.length
const totalBeats = shippingBeat + timing.shipping.offsets.length
const short = { BOARD, cells, obstruction, canLand, throwZone, shippingBeat, totalBeats }

// Mulberry32. Store the cursor in the snapshot so a replay can resume mid-round.
export function choose(state, options) {
  let t = state.rng = (state.rng + 0x6D2B79F5) >>> 0
  t = Math.imul(t ^ t >>> 15, t | 1)
  t ^= t + Math.imul(t ^ t >>> 7, t | 61)
  const fraction = ((t ^ t >>> 14) >>> 0) / 2 ** 32
  return options[Math.floor(fraction * options.length)]
}

export function createState(seed, board, version) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError('Use a uint32 seed')
  return {
    version, seed, rng: seed, beat: -1, phase: 'stocking', score: 0,
    elf: { ...board.outlet, facing: 'left', held: null },
    gifts: [], order: null, incoming: [], shipped: [],
  }
}

export function createGame(seed = 1) {
  const state = createState(seed, BOARD, RULES_VERSION)
  const left = choose(state, ['train', 'bear'])
  state.gifts = [
    { id: 1, toy: left, paper: null, x: 1, y: 4 },
    { id: 2, toy: left === 'bear' ? 'train' : 'bear', paper: null, x: 3, y: 4 },
  ]
  state.order = {
    toy: choose(state, state.gifts).toy, paper: choose(state, ['blue', 'red']),
    quantity: 1, destination: 'London',
  }
  // Preselect supply so throwing cannot change the conveyor or future demand.
  state.incoming = [8, 24, 40].map((beat, i) => ({
    beat, gift: { id: i + 3, toy: choose(state, ['train', 'bear']), paper: null },
  }))
  return state
}

function visibleGift({ id, toy, paper }) {
  const box = { id, shape: 'box', paper }
  return paper ? box : { ...box, toy }
}

export function visibleElf(elf) {
  return { ...elf, held: elf.held && visibleGift(elf.held) }
}

export function playerView(state, level = short) {
  const { phase, beat, score, elf, gifts, order } = state
  const bay = state.bay ?? level.BOARD.bay
  const distance = Math.abs(elf.x - bay.x) + Math.abs(elf.y - bay.y)
  return {
    phase, beat, score,
    elf: visibleElf(elf),
    target: ahead(elf),
    gifts: gifts.map(gift => ({ x: gift.x, y: gift.y, ...visibleGift(gift) })),
    sleigh: phase === 'shipping' && order
      ? { remaining: level.totalBeats - beat, order: distance === 1 ? { ...order } : null }
      : null,
    throwZone: level.throwZone(state).map(cell => ({ ...cell })),
  }
}

const blocked = reason => ({ type: 'blocked', reason })

function use(state, elf, target, level) {
  const { BOARD, obstruction, canLand } = level
  const { gifts, order } = state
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
    if (state.phase !== 'shipping' || !order || !at(state.bay ?? BOARD.bay)(target) ||
        order.toy !== held.toy || order.paper !== held.paper) {
      return { type: 'reject' }
    }
    state.shipped.push(held)
    elf.held = null
    if (--order.quantity) return { type: 'load' }
    state.order = null
    state.score++
    return { type: 'deliver' }
  }
  if (tile) return blocked(tile)
  if (!canLand(state, target)) return blocked('unsafe')
  gifts.push({ ...held, ...target })
  elf.held = null
  return { type: 'place' }
}

function act(state, action, elf = state.elf, level = short) {
  const { obstruction, throwZone } = level
  if (Object.hasOwn(directions, action)) {
    elf.facing = action
    const target = ahead(elf)
    const tile = obstruction(state, target)
    if (tile) return blocked(tile)
    Object.assign(elf, target)
    return { type: 'move' }
  }
  if (action === 'use') return use(state, elf, ahead(elf), level)
  if (action === 'unwrap') {
    if (!elf.held?.paper) return blocked('bare')
    elf.held.paper = null
    return { type: 'unwrap' }
  }
  if (action === 'throw') {
    if (!elf.held) return blocked('empty')
    const options = throwZone(state, elf)
    if (!options.length) return blocked('no-landing')
    const to = { ...choose(state, options) }
    state.gifts.push({ ...elf.held, ...to })
    elf.held = null
    return { type: 'throw', from: { x: elf.x, y: elf.y }, to }
  }
  throw new RangeError('Unknown action: ' + action)
}

function soloActions(state, intents, act) {
  return intents.length ? [act(state, intents[0].action)] : []
}

// The caller owns tap timing. Warning and count-in consume no playable beats.
export function step(previous, beatIndex, intents = [], resolve = soloActions, level = short) {
  const { BOARD, shippingBeat, totalBeats, canLand } = level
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
  events.push(...resolve(state, intents, (game, action, elf) => act(game, action, elf, level), level))
  if (state.incoming[0]?.beat <= beatIndex && canLand(state, BOARD.outlet)) {
    const { gift } = state.incoming.shift()
    state.gifts.push({ ...gift, ...BOARD.outlet })
    events.push({ type: 'supply' })
  }
  if (beatIndex === totalBeats - 1) {
    state.phase = 'finished'
    events.push({ type: 'phase', phase: state.phase })
  }
  return { state, events }
}
