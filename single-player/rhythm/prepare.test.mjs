import test from 'node:test'
import assert from 'node:assert/strict'
import { createRhythm } from './index.mjs'

test('warmup needs no audio gesture and a cancelled start cannot play later', async t => {
  const sources = []
  let worker, contexts = 0
  globalThis.Worker = class {
    constructor() {
      assert.equal(worker, undefined)
      worker = this
    }
    terminate() { this.terminated = true }
  }
  globalThis.AudioContext = class {
    constructor() { contexts++ }
    state = 'running'
    currentTime = 0
    createGain() {
      return { gain: { setValueAtTime() {}, cancelScheduledValues() {} }, connect() {} }
    }
    createBuffer() {
      return { copyToChannel(pcm, channel) { this[channel] = pcm } }
    }
    createBufferSource() {
      const source = { connect() {}, start() {}, stop() {}, disconnect() {} }
      sources.push(source)
      return source
    }
  }
  const rhythm = createRhythm()
  t.after(() => {
    rhythm.stop()
    delete globalThis.Worker
    delete globalThis.AudioContext
  })

  rhythm.prepare()
  rhythm.prepare()
  assert.equal(contexts, 0)
  const cancelled = rhythm.start()
  assert.equal(contexts, 1)
  rhythm.stop()
  const stereo = n => [Float32Array.of(n), Float32Array.of(-n)]
  const layers = { backing: stereo(1), chimes: stereo(2), brass: stereo(3) }
  worker.onmessage({ data: { prepared: { layers, time: -1.5 }, bell: stereo(4) } })
  assert.equal(await cancelled, false)
  assert.equal(worker.terminated, true)
  assert.equal(sources.length, 0)

  assert.equal(await rhythm.start(), true)
  rhythm.bell()
  assert.deepEqual(sources.map(node => node.buffer[0][0]), [1, 2, 3, 4])
  assert.equal(await rhythm.start(), true)
  assert.equal(sources[0].buffer, sources[4].buffer)
  assert.equal(contexts, 1)
})
