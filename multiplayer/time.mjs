import { roundTiming } from '../music/timing.mjs'

function arrangement(length, leadIn) {
  const timing = roundTiming(length)
  return { length, leadIn, timing, beats:[...timing.stocking.offsets, ...timing.shipping.offsets] }
}

// A missing length means the original tutorial, including rooms still live on an older gateway.
const short = arrangement('short', 2400)
const full = arrangement('full', 3200)
export function schedule(length = 'short') {
  if (length === 'full') return full
  if (length === 'short') return short
  throw new RangeError('Unknown shift length')
}

export const { timing, beats } = short
export const grace = 160
export const returnDelay = 250
export const levelDuration = length => schedule(length).leadIn + schedule(length).timing.shipping.end
export const roundDuration = both => levelDuration('short') + (both ? levelDuration('full') : 0) + returnDelay
export function period(beat, length) {
  const { stocking, shipping } = schedule(length).timing
  return 60000 / (beat < stocking.offsets.length ? stocking : shipping).bpm
}
export const windowMs = (beat, length) => Math.min(90, Math.round(period(beat,length) * .18))
export const actions = ['up', 'right', 'down', 'left', 'use', 'throw', 'unwrap']

export function cueTiming(ms, length = 'short') {
  const { timing } = schedule(length)
  const radius = windowMs(ms < timing.warning ? 0 : timing.stocking.offsets.length, length)
  return { length, earlyMs: radius, lateMs: radius }
}

export function judge(ms, length) {
  const { timing, beats } = schedule(length)
  if (ms < 0 || ms >= timing.shipping.end || (ms >= timing.warning && ms < timing.shipping.start)) {
    return { reason: 'frozen' }
  }
  const last = beats.findLastIndex(t => t <= ms)
  const beat = beats[last + 1] - ms < ms - beats[last] ? last + 1 : last
  const error = ms - beats[beat]
  return { beat, error, reason: Math.abs(error) <= windowMs(beat,length) ? null : error < 0 ? 'early' : 'late' }
}

export function estimate(samples) {
  const fastest = samples.toSorted((a,b) => a.rtt - b.rtt).slice(0,3)
  const offset = fastest.map(s => s.offset).sort((a,b) => a - b)[1]
  return { offset, rtt: fastest[1].rtt, uncertainty: fastest[2].rtt / 2 }
}
