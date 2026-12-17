import assert from 'node:assert/strict'
import test from 'node:test'
import { audibleMs, createRhythm } from './index.mjs'
import { frameAt, judgeAt } from './timeline.mjs'

test('only the 48 playable contacts accept taps, including the edges of each window', () => {
  for (let beat = 0; beat < 48; beat++) {
    const at = beat < 16 ? 500 * beat : 11200 + 400 * (beat - 16)
    const first = beat === 0 || beat === 16
    assert.equal(frameAt(at).beat, beat)
    assert.equal(frameAt(at).pulse, 1)
    assert.equal(frameAt(at - 91).open, false)
    assert.equal(frameAt(at - 90).open, !first)
    assert.equal(frameAt(at).open, true)
    assert.equal(frameAt(at + 90).open, true)
    assert.equal(frameAt(at + 91).open, false)
    assert.equal(frameAt(at + 90).closedBeat, beat - 1)
    assert.equal(frameAt(at + 91).closedBeat, beat)
    assert.equal(judgeAt(at - 91).reason, first ? 'frozen' : 'early')
    assert.equal(judgeAt(at - 90).reason, first ? 'frozen' : 'hit')
    assert.deepEqual(judgeAt(at), { accepted: true, reason: 'hit', beat, errorMs: 0 })
    assert.equal(judgeAt(at + 90).reason, 'hit')
    assert.equal(judgeAt(at + 91).reason, 'late')
  }
  assert.equal(frameAt(23999).lead, 0)
  assert.equal(frameAt(24000).phase, 'finish')
  assert.equal(frameAt(24000).open, false)
  assert.equal(frameAt(24000).closedBeat, 47)
  assert.equal(judgeAt(24000).reason, 'frozen')
})

test('count in at each tempo and keep the whole break frozen', () => {
  for (const [at, count] of [[-1500, 3], [-1000, 2], [-500, 1], [10000, 3], [10400, 2], [10800, 1]]) {
    const frame = frameAt(at)
    assert.equal(frame.count, count)
    assert.equal(frame.pulse, 1)
    assert.equal(frame.open, false)
    assert.equal(frame.period, at < 0 ? 500 : 400)
    assert.equal(frame.beat, at < 0 ? -1 : 15)
  }
  assert.equal(frameAt(8000).phase, 'warning')
  assert.equal(frameAt(10000).phase, 'countIn')
  assert.equal(frameAt(11200).phase, 'shipping')
  for (let ms = 8000; ms < 11200; ms++) {
    assert.equal(judgeAt(ms).reason, 'frozen')
    assert.equal(frameAt(ms).open, false)
    assert.equal(frameAt(ms).closedBeat, 15)
  }
})

test('the 125 ms approach brightens before taps open, independently of the late edge', () => {
  assert.equal(frameAt(375).lead, 0)
  assert.ok(frameAt(400).lead > 0)
  assert.equal(frameAt(400, { leadMs: 85 }).lead, 0)
  assert.equal(frameAt(499, { leadMs: 0 }).lead, 0)
  assert.equal(judgeAt(400).reason, 'early')
  assert.equal(judgeAt(625).reason, 'late')
  assert.equal(judgeAt(625, { lateMs: 125 }).reason, 'hit')
  assert.equal(frameAt(625, { lateMs: 125 }).closedBeat, 0)
  assert.equal(frameAt(625, { lateMs: 125 }).open, true)
  assert.equal(frameAt(626, { lateMs: 125 }).open, false)
})

test('lights meet on the audible beat and stay together through the late edge', () => {
  for (const [at, period] of [[0, 500], [11200, 400]]) {
    for (const lateMs of [90, 125]) {
      const travel = ms => frameAt(at + ms, { lateMs }).travel
      assert.equal(travel(0), 1)
      assert.equal(travel(lateMs), 1)
      assert.ok(travel(lateMs + 1) < .01)
      assert.equal(travel((period + lateMs) / 2), .5)
      assert.ok(travel(period - 1) > .99 && travel(period - 1) < 1)
      assert.equal(travel(period), 1)
    }
  }
  // No extra contact on the way into the warning or the final score.
  assert.equal(frameAt(7999).travel, 0)
  assert.equal(frameAt(23999).travel, 0)
})

test('estimate audible output using timestamps or latency, never both', () => {
  const context = { state: 'running', currentTime: 9, outputLatency: .25, baseLatency: .125 }
  assert.equal(audibleMs(context, 5000), 8625)
  context.getOutputTimestamp = () => ({ contextTime: 0, performanceTime: 0 })
  assert.equal(audibleMs(context, 5000), 8625)
  context.getOutputTimestamp = () => ({ contextTime: 8.5, performanceTime: 4960 })
  assert.equal(audibleMs(context, 5000), 8540)
})

test('an early tap closes its own window without interrupting the approach', async t => {
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const rhythm = createRhythm()
  await rhythm.start()
  now = 1500 + 410
  assert.equal(rhythm.frame().open, true)
  assert.equal(rhythm.judge(now).accepted, true)
  assert.equal(rhythm.frame().open, false)
  now = 1500 + 500
  assert.equal(rhythm.frame().travel, 1)
  assert.equal(rhythm.frame().open, false)
  now = 1500 + 910
  assert.equal(rhythm.frame().open, true)
  assert.equal(rhythm.judge(now).accepted, true)
})

test('silence still supports delayed DOM input, one action per beat, skips and clean replay', async t => {
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const rhythm = createRhythm()
  assert.equal(await rhythm.start(), false)
  assert.equal(rhythm.frame().count, 3)
  now = 1670
  assert.equal(rhythm.judge(1499).reason, 'frozen')
  assert.equal(rhythm.judge(1510).errorMs, 10)
  assert.equal(rhythm.judge(1520).reason, 'used')
  now = 1909
  assert.equal(rhythm.judge(now).reason, 'early')
  now = 1910
  assert.equal(rhythm.judge(performance.timeOrigin + now).beat, 1)
  now = 12730
  assert.equal(rhythm.frame().closedBeat, 15)
  assert.equal(rhythm.judge(9000).reason, 'late')
  assert.equal(rhythm.judge(12699).reason, 'frozen')
  assert.equal(rhythm.judge(12700).reason, 'hit')
  await rhythm.start()
  assert.equal(rhythm.frame().beat, -1)
  now += 1500
  assert.equal(rhythm.judge(now).reason, 'hit')
  rhythm.stop()
  assert.equal(rhythm.judge(now).reason, 'frozen')
})

test('the score follows visible gifts, shares mute with the bell and stops on replay', async t => {
  // Real arrangement and renderer. Record the buffers and faders sent to Web Audio.
  const gains = [], sources = []
  let clock
  globalThis.AudioContext = class {
    constructor() { clock = this }
    state = 'running'
    currentTime = 0
    createGain() {
      const gain = {
        setTargetAtTime(value) { this.value = value },
        setValueAtTime(value) { this.value = value },
        cancelScheduledValues() {},
      }
      gains.push(gain)
      return { gain, connect() {} }
    }
    createBuffer() {
      return { copyToChannel(pcm, channel) { this[channel] = pcm } }
    }
    createBufferSource() {
      const source = {
        connect(node) { this.output = node }, disconnect() {},
        start(at) { this.at = at }, stop() { this.stopped = true },
      }
      sources.push(source)
      return source
    }
  }
  const rhythm = createRhythm()
  t.after(() => {
    rhythm.stop()
    delete globalThis.AudioContext
  })
  assert.equal(await rhythm.start(), true)
  assert.ok(sources.some(node => node.buffer[0].some(sample => sample !== 0)))
  clock.currentTime = sources[0].at + 1.5
  assert.equal(rhythm.frame().beat, 0)

  const mix = (held, gifts = []) => {
    rhythm.setGifts({ x: 0, y: 0, held }, gifts)
    return gains.map(gain => gain.value)
  }
  const bare = { shape: 'box', paper: null, toy: 'bear' }
  assert.notDeepEqual(mix(bare), mix({ ...bare, toy: 'train' }))
  const red = { shape: 'box', paper: 'red' }
  const near = mix(red)
  assert.deepEqual(mix({ ...red, id: 99, toy: 'train' }), near)
  assert.notDeepEqual(mix(null, [{ ...red, x: 2, y: 0 }]), near)
  assert.deepEqual(mix(null, [{ ...red, x: 5, y: 0 }]), mix(null))

  rhythm.bell()
  const bell = sources.at(-1)
  assert.ok(bell.buffer[0].some(sample => sample !== 0))
  rhythm.setMuted(true)
  assert.equal(bell.output.gain.value, 0)
  clock.currentTime += .5
  assert.equal(rhythm.frame().beat, 1)
  const previous = sources.slice()
  await rhythm.start()
  assert.ok(previous.every(node => node.stopped))
  assert.equal(rhythm.frame().beat, -1)
})
