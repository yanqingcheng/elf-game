import { BOARD as workshop } from '../../shared/warehouse.mjs'
import { BOARD as warehouse } from '../../shared/full.mjs'
import { desk } from '../../music/ensemble.mjs'
import { renderer } from '../../music/render.mjs'
import { rate } from '../../music/kit.mjs'

// Use the nearest roll, so standing between two machines never doubles the
// volume. The public bay position suffices even when its order is still hidden.
export function landmarkMix({ elf, sleigh }, length = 'short') {
  const board = length === 'full' ? warehouse : workshop
  function level(point, radius) {
    const distance = Math.hypot(point.x - elf.x, point.y - elf.y)
    const t = Math.max(0, Math.min(1, (radius - distance) / (radius - 1)))
    return t * t * (3 - 2 * t)
  }
  return {
    paper: Math.max(...board.stations.map(station => level(station, 2.5))),
    bells: sleigh ? level(sleigh.bay ?? board.bay, 3) : 0,
  }
}

// Four steps of percussion in the same acoustic space as the orchestra.
function bar(ctx, part, bpm) {
  const events = [], step = 60 / bpm
  const { hit } = desk(events, 0, step)
  if (part === 'paper') {
    // Brush, pull, snip. Leave the downbeats clear for the dancing feet.
    for (const i of [0, 2]) {
      hit(part, 'hat', i + .25, 54, .10, 1, -.25)
      hit(part, 'hat', i + .375, 61, .19, 1, .12)
      hit(part, 'block', i + .5, i ? 85 : 90, .16, 1, .22)
      hit(part, 'block', i + 1.25, 78, .105, 1, -.15)
    }
  } else {
    // A paired jingle on each upbeat, after the sleigh docks.
    for (let i = 0; i < 4; i++) {
      hit(part, 'jingle', i + .5, 60, i % 2 ? .21 : .29, 1, -.14)
      hit(part, 'jingle', i + .75, 66, .15, 1, .19)
    }
  }
  const duration = 4 * step
  const [left, right] = renderer({ parts: [part], events, duration })(duration).layers[part]
  const clip = ctx.createBuffer(2, left.length, rate)
  clip.copyToChannel(left, 0)
  clip.copyToChannel(right, 1)
  return clip
}

export function landmarkBand(ctx, output) {
  const clips = new Map(), playing = []
  const faders = { paper: ctx.createGain(), bells: ctx.createGain() }
  for (const node of Object.values(faders)) node.connect(output)
  let length

  function loop(part, movement, zero) {
    const start = zero + movement.start / 1000
    const end = zero + movement.end / 1000
    if (ctx.currentTime >= end) return
    const key = part + movement.bpm
    if (!clips.has(key)) clips.set(key, bar(ctx, part, movement.bpm))
    const source = ctx.createBufferSource()
    source.buffer = clips.get(key)
    source.loop = true
    source.connect(faders[part])
    // On a late join or resync, seek to the orchestra's current subdivision.
    const when = Math.max(start, ctx.currentTime)
    if (when >= end) return
    source.start(when, (when - start) % source.buffer.duration, end - when)
    playing.push(source)
  }

  function stop() {
    for (const node of playing) {
      node.stop()
      node.disconnect()
    }
    playing.length = 0
    for (const { gain } of Object.values(faders)) {
      gain.cancelScheduledValues(0)
      gain.setValueAtTime(0, ctx.currentTime)
    }
  }

  return {
    stop,
    start(zero, timing, mode) {
      stop()
      length = mode
      loop('paper', timing.stocking, zero)
      loop('paper', timing.shipping, zero)
      loop('bells', timing.shipping, zero)
    },
    mix(view) {
      const levels = landmarkMix(view, length)
      for (const [part, node] of Object.entries(faders)) {
        node.gain.setTargetAtTime(levels[part], ctx.currentTime, .032)
      }
    },
  }
}
