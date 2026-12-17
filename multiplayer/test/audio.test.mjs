import test from 'node:test'
import assert from 'node:assert/strict'
import { landmarkMix } from '../client/landmarks.mjs'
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
        start(when, offset, duration) {
          this.offset = offset
          this.when = when
          this.end = when + (duration ?? this.buffer.duration - offset)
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
  assert.equal(active().filter(s => !s.loop).length, 3)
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
  assert.equal(active().filter(s => !s.loop).length, 3)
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
  assert.ok(Math.abs(active().filter(s => !s.loop).at(-1).end - 42.975) < .001)

  sound.start(0, 'short')
  assert.equal(active().filter(s => !s.loop).length, 3)
  assert.ok(active().filter(s => !s.loop).every(s => Math.abs(s.end - 65.175) < .001))
  sound.stop()
})

test('only local distance to a machine or an occupied bay drives the percussion', () => {
  const mix = (x, y, sleigh, length) => landmarkMix({ elf:{x,y}, sleigh }, length)
  assert.deepEqual(mix(2, 2, null), {paper:1, bells:0}) // Between two rolls.
  assert.ok(mix(2, 4, null).paper < .1)
  assert.deepEqual(mix(2, 5, {order:null}), {paper:0, bells:0})
  assert.equal(mix(2, 1, {order:null}).bells, 1)
  assert.equal(mix(2, 2, {order:null}).bells, .5)
  const left = {bay:{x:1, y:0}}, right = {bay:{x:5, y:0}}
  assert.equal(mix(1, 1, left, 'full').bells, 1)
  assert.equal(mix(1, 1, right, 'full').bells, 0)
  assert.equal(mix(5, 1, right, 'full').bells, 1)
  for (const [x,y] of [[1,2],[5,2],[2,6],[4,6]]) {
    assert.equal(mix(x, y, null, 'full').paper, 1)
  }
})

test('station and sleigh parts follow the score through count-in, resync, delivery and quit', async t => {
  const active = listen(t)
  const loops = () => active().filter(s => s.loop)
  const sound = soundtrack()
  await sound.unlock()
  sound.start(-2500)
  assert.deepEqual(loops().map(s => [s.when, s.end, s.buffer.duration].map(x => +x.toFixed(3))), [
    [42.475, 50.475, 2], [53.675, 66.475, 1.6], [53.675, 66.475, 1.6],
  ])
  const view = {elf:{seat:0,x:2,y:1},elves:[],gifts:[],sleigh:null}
  sound.mix(view)
  assert.ok(loops()[0].gain.value > .8)
  assert.equal(loops()[2].gain.value, 0)
  sound.start(8500)
  assert.equal(loops().length, 2)
  assert.ok(loops()[0].gain.value > .8)
  sound.mix({...view, sleigh:{order:null}})
  assert.equal(loops()[1].gain.value, 1)
  sound.start(13500)
  assert.equal(loops()[1].gain.value, 1)
  assert.ok(Math.abs(loops()[1].offset - .725) < .001)
  sound.mix(view)
  assert.equal(loops()[1].gain.value, 0)
  sound.stop()
  assert.equal(active().length, 0)
})
