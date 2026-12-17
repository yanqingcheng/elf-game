import test from 'node:test'
import assert from 'node:assert/strict'
import { soundtrack } from '../client/audio.mjs'

// Keep the real score, renderer and mixer. Record what reaches the device.
function listen(t) {
  const sources = []
  const original = globalThis.AudioContext
  t.after(() => {
    if (original) globalThis.AudioContext = original
    else delete globalThis.AudioContext
  })
  globalThis.AudioContext = class {
    currentTime = 40
    state = 'running'
    outputLatency = .025
    createGain() {
      return { connect() {}, gain: {
        setTargetAtTime(value) { this.value = value },
        setValueAtTime(value) { this.value = value },
        cancelScheduledValues() {}, exponentialRampToValueAtTime() {},
      } }
    }
    createOscillator() {
      return { frequency: {}, connect: node => node, start() {}, stop() {} }
    }
    createBuffer(_, frames, rate) {
      return { duration: frames / rate, copyToChannel() {} }
    }
    createBufferSource() {
      return {
        connect(node) { this.gain = node.gain },
        start(when, offset) {
          this.when = when
          this.end = when + this.buffer.duration - offset
          sources.push(this)
        },
        stop() { this.stopped = true }, disconnect() {},
      }
    }
  }
  return () => sources.filter(source => !source.stopped)
}

test('co-op prepares the tutorial off the input thread and reuses it on reconnect', async t => {
  const active = listen(t)
  const original = globalThis.Worker
  let worker
  globalThis.Worker = class {
    constructor() { worker = this }
    terminate() { this.terminated = true }
  }
  t.after(() => {
    if (original) globalThis.Worker = original
    else delete globalThis.Worker
  })
  const sound = soundtrack()
  assert.ok(worker, 'render before the player taps Join')
  const first = sound.unlock()
  const again = sound.unlock()
  const stereo = [new Float32Array(48), new Float32Array(48)]
  worker.onmessage({ data:{ prepared:{ layers:{ backing:stereo, chimes:stereo, brass:stereo }, time:-1.5 } } })
  await Promise.all([first, again])
  assert.ok(worker.terminated)
  sound.start(-2500)
  assert.equal(active().length, 3)
  const clip = active()[0].buffer
  assert.ok(clip.duration < .01, 'use the supplied samples instead of rendering again')
  sound.stop()
  await sound.unlock()
  sound.start(-2500)
  assert.equal(active()[0].buffer, clip)
  sound.stop()
})

test('the room clock drives the opening, full score, late rejoin and tutorial replay', async t => {
  const active = listen(t)
  const sound = soundtrack()
  await sound.unlock()
  sound.start(-2500)
  assert.equal(active().length, 3)
  assert.equal(active()[0].when, 40.975) // Three knocks, allowing for output latency.

  sound.start(-2500, 'full')
  const full = active()
  assert.equal(full.filter(s => s.when === 40.975).length, 5)
  assert.ok(full.length > 5, 'queue more than the first page')
  sound.mix({
    elf: { seat: 0, x: 3, y: 4, held: { paper: 'green' } },
    elves: [{ seat: 1, x: 4, y: 4, held: { paper: 'gold' } }],
    gifts: [],
  })
  const gains = () => active().slice(0, 5).map(s => s.gain.value)
  assert.deepEqual(gains().slice(0, 4), [1, 0, 0, 1])
  assert.ok(gains()[4] > 0 && gains()[4] < 1, 'a nearby teammate contributes gold')
  const before = gains()
  sound.start(48100, 'full')
  assert.deepEqual(gains(), before, 'resync keeps the mix through the breather')
  assert.ok(full.every(s => s.stopped && !s.onended))

  sound.stop()
  assert.equal(active().length, 0)
  sound.start(139000, 'full')
  assert.deepEqual(gains(), [1, 0, 0, 0, 0])
  assert.ok(Math.abs(active()[0].when - 40) < .001)
  // Three seconds of music remain, including the 1.2 s coda.
  assert.ok(Math.abs(active().at(-1).end - 42.975) < .001)

  sound.start(0, 'short')
  assert.equal(active().length, 3)
  assert.ok(active().every(s => Math.abs(s.end - 65.175) < .001))
  sound.stop()
})
