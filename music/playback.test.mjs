import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusic } from './player.mjs'
import { renderer } from './render.mjs'
import { score } from './score.mjs'

// Record only the scheduling boundary. Use the real score and rendered samples.
function recorder() {
  const scheduled = []
  const context = {
    currentTime: 4,
    createGain: () => ({ connect() {}, gain: { cancelScheduledValues() {}, setValueAtTime() {} } }),
    createBuffer: (_, frames, rate) => ({
      duration: frames / rate, rate,
      copyToChannel(data, channel) { this[channel] = data },
    }),
    createBufferSource: () => ({
      connect() {}, disconnect() {}, stop() { this.stopped = true },
      start(when, offset) { scheduled.push({ node: this, when, offset }) },
    }),
  }
  return { context, scheduled }
}

test('all 48 short-round steps are queued before play can stall the main thread', () => {
  const { context, scheduled } = recorder()
  const music = createMusic(context)
  try {
    const zero = music.start({ at: 5, countIn: true })
    assert.equal(zero, 6.5)
    assert.equal(scheduled.length, 3)
    for (const { node, when, offset } of scheduled) {
      assert.equal(when, 5)
      assert.equal(offset, 0)
      assert.ok(when + node.buffer.duration - offset >= zero + 24, 'a timer must not be needed to finish')
    }
    const { buffer } = scheduled[0].node
    for (const ms of [...music.timing.stocking.offsets, ...music.timing.shipping.offsets]) {
      const first = Math.round(buffer.rate * (1.5 + ms / 1000))
      const attack = buffer[0].subarray(first, first + Math.round(.022 * buffer.rate))
      assert.ok(attack.some(x => Math.abs(x) > .07), 'missing attack at ' + ms)
    }
    const landing = music.start({ at: 40, offset: 11.2 })
    assert.equal(landing, 28.8)
    assert.ok(scheduled.slice(0, 3).every(({ node }) => node.stopped))
    assert.equal(scheduled[3].offset, 12.7)
    assert.equal(scheduled[3].node.buffer, buffer)
  } finally {
    music.stop()
  }
})

test('five streaming parts reconstruct the continuous coda across joins, seek and stop', () => {
  const { context, scheduled } = recorder()
  const music = createMusic(context, { length: 'full' })
  const from = 133
  const at = 6
  assert.equal(music.start({ at, offset: from }), at - from)
  assert.equal(scheduled.length, 15)
  const { rate } = scheduled[0].node.buffer
  // All five sources end. Only one of them should queue the last page.
  context.currentTime = at + scheduled[0].node.buffer.duration
  for (const { node } of scheduled.slice(0, 5)) node.onended()
  assert.equal(scheduled.length, 20)
  const { layers } = renderer(score('full'), from)(music.duration - from)
  for (const [index, part] of music.parts.entries()) {
    const expected = layers[part][0]
    const actual = new Float32Array(expected.length)
    for (let n = index; n < scheduled.length; n += music.parts.length) {
      const { node, when, offset } = scheduled[n]
      const pos = Math.round((when - at) * rate)
      assert.equal(offset, 0)
      const samples = node.buffer[0]
      assert.ok(pos + samples.length <= actual.length)
      for (let i = 0; i < samples.length; i++) actual[pos + i] += samples[i]
    }
    const mismatch = actual.findIndex((v, i) => !(Math.abs(v - expected[i]) < 1e-6))
    assert.equal(mismatch, -1, part + ' discontinuity at frame ' + mismatch)
  }
  music.stop()
  assert.ok(scheduled.slice(5).every(({ node }) => node.stopped && node.onended === null))
})
