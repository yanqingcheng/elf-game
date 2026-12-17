import { roundTiming } from '../../music/timing.mjs'

// Milliseconds relative to the first playable downbeat. The opening knocks and
// the mid-round count-in are audible pulses, never playable beats.
const schedules = new Map()
function schedule(length = 'short') {
  if (!schedules.has(length)) {
    const timing = roundTiming(length)
    const { stocking, countIn, shipping } = timing
    const stockPeriod = 60000 / stocking.bpm
    const shipPeriod = 60000 / shipping.bpm
    const beats = [...stocking.offsets, ...shipping.offsets]
    const pulses = [
      -3 * stockPeriod, -2 * stockPeriod, -stockPeriod,
      ...stocking.offsets, ...countIn, ...shipping.offsets,
    ]
    schedules.set(length, { ...timing, stockPeriod, shipPeriod, beats, pulses })
  }
  return schedules.get(length)
}

export function openingFor(length) {
  return -schedule(length).pulses[0]
}

export const openingMs = openingFor()
export const soloTiming = { earlyMs: 130, lateMs: 165, leadMs: 150 }

function phaseAt(ms, { stocking, warning, countIn, shipping }) {
  if (ms < stocking.start) return 'ready'
  if (ms < warning) return 'stocking'
  if (ms < countIn[0]) return 'warning'
  if (ms < shipping.start) return 'countIn'
  if (ms < shipping.end) return 'shipping'
  return 'finish'
}

export function frameAt(ms, { length, leadMs = 125, earlyMs = 90, lateMs = 90, usedBeat = -1 } = {}) {
  const round = schedule(length)
  const { stocking, shipping, warning, stockPeriod, shipPeriod, beats, pulses } = round
  const phase = phaseAt(ms, round)
  const period = ms < warning ? stockPeriod : shipPeriod
  const beat = beats.findLastIndex(at => at <= ms)
  const remaining = phase === 'stocking' ? stocking.offsets.length - beat
    : phase === 'shipping' ? beats.length - beat : 0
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
  const tap = judgeAt(ms, { length, earlyMs, lateMs })
  const open = tap.accepted && tap.beat > usedBeat
  let count = null
  if (phase === 'ready' && i >= 0) count = 3 - i
  if (phase === 'countIn') count = Math.ceil((shipping.start - ms) / period)
  return { ms, phase, count, beat, remaining, closedBeat, period, progress, travel, open, pulse, lead }
}

export function judgeAt(ms, { length, earlyMs = 90, lateMs = 90 } = {}) {
  const round = schedule(length)
  const { beats } = round
  const phase = phaseAt(ms, round)
  if (phase !== 'stocking' && phase !== 'shipping') {
    return { accepted: false, reason: 'frozen', beat: -1, errorMs: null }
  }
  const previous = beats.findLastIndex(at => at <= ms)
  const beat = beats[previous + 1] - ms < ms - beats[previous] ? previous + 1 : previous
  const errorMs = ms - beats[beat]
  const reason = errorMs < -earlyMs ? 'early' : errorMs > lateMs ? 'late' : 'hit'
  return { accepted: reason === 'hit', reason, beat, errorMs }
}
