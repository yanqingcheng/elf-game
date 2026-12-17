import { roundTiming } from '../../music/timing.mjs'

// Milliseconds relative to the first playable downbeat. The opening knocks and
// the mid-round count-in are audible pulses, never playable beats.
const { stocking, warning, countIn, shipping } = roundTiming('short')
const stockPeriod = 60000 / stocking.bpm
const shipPeriod = 60000 / shipping.bpm
export const openingMs = 3 * stockPeriod
const beats = [...stocking.offsets, ...shipping.offsets]
const pulses = [
  -openingMs, -2 * stockPeriod, -stockPeriod,
  ...stocking.offsets, ...countIn, ...shipping.offsets,
]

function phaseAt(ms) {
  if (ms < stocking.start) return 'ready'
  if (ms < warning) return 'stocking'
  if (ms < countIn[0]) return 'warning'
  if (ms < shipping.start) return 'countIn'
  if (ms < shipping.end) return 'shipping'
  return 'finish'
}

export function frameAt(ms, { leadMs = 125, lateMs = 90, usedBeat = -1 } = {}) {
  const phase = phaseAt(ms)
  const period = ms < warning ? stockPeriod : shipPeriod
  const beat = beats.findLastIndex(at => at <= ms)
  const closedBeat = beats.findLastIndex(at => at + lateMs < ms)
  const i = pulses.findLastIndex(at => at <= ms)
  const age = i < 0 ? Infinity : ms - pulses[i]
  const until = (pulses[i + 1] ?? Infinity) - ms
  const progress = age < period ? age / period : 0
  // Hold contact for late taps. Aim for an actual pulse, so a rest never
  // winds up to a phantom beat at the end of a movement.
  const travel = age <= lateMs ? 1 : Math.max(0, 1 - until / Math.max(1, period - lateMs))
  const pulse = Math.max(0, 1 - age / 180) ** 2
  const lead = until < leadMs ? 1 - until / leadMs : 0
  // Early taps belong to the upcoming beat, before the board has reached it.
  const tap = judgeAt(ms, { lateMs })
  const open = tap.accepted && tap.beat > usedBeat
  let count = null
  if (phase === 'ready' && i >= 0) count = 3 - i
  if (phase === 'countIn') count = Math.ceil((shipping.start - ms) / period)
  return { ms, phase, count, beat, closedBeat, period, progress, travel, open, pulse, lead }
}

export function judgeAt(ms, { lateMs = 90 } = {}) {
  const phase = phaseAt(ms)
  if (phase !== 'stocking' && phase !== 'shipping') {
    return { accepted: false, reason: 'frozen', beat: -1, errorMs: null }
  }
  const previous = beats.findLastIndex(at => at <= ms)
  const beat = beats[previous + 1] - ms < ms - beats[previous] ? previous + 1 : previous
  const errorMs = ms - beats[beat]
  const reason = errorMs < -90 ? 'early' : errorMs > lateMs ? 'late' : 'hit'
  return { accepted: reason === 'hit', reason, beat, errorMs }
}
