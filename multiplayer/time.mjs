import { roundTiming } from '../music/timing.mjs'

export const timing = roundTiming('short')
export const beats = [...timing.stocking.offsets, ...timing.shipping.offsets]
export const grace = 160
export const period = beat => 60000 / (beat < timing.stocking.offsets.length ? timing.stocking : timing.shipping).bpm
export const windowMs = beat => Math.min(90, Math.round(period(beat) * .18))
export const actions = ['up', 'right', 'down', 'left', 'use', 'throw', 'unwrap']

export function cueTiming(ms) {
  const radius = windowMs(ms < timing.warning ? 0 : timing.stocking.offsets.length)
  return { earlyMs: radius, lateMs: radius }
}

export function judge(ms) {
  if (ms < 0 || ms >= timing.shipping.end || (ms >= timing.warning && ms < timing.shipping.start)) {
    return { reason: 'frozen' }
  }
  const last = beats.findLastIndex(t => t <= ms)
  const beat = beats[last + 1] - ms < ms - beats[last] ? last + 1 : last
  const error = ms - beats[beat]
  return { beat, error, reason: Math.abs(error) <= windowMs(beat) ? null : error < 0 ? 'early' : 'late' }
}

export function estimate(samples) {
  const fastest = samples.toSorted((a,b) => a.rtt - b.rtt).slice(0,3)
  const offset = fastest.map(s => s.offset).sort((a,b) => a - b)[1]
  return { offset, rtt: fastest[1].rtt, uncertainty: fastest[2].rtt / 2 }
}
