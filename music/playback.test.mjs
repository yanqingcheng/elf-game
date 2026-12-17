import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusic } from './player.mjs'

// Record only the scheduling boundary. Use the real score and rendered samples.
test('all 48 short-round steps are queued before play can stall the main thread', () => {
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
