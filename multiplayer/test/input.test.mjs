import assert from 'node:assert/strict'
import test from 'node:test'
import { beatInput } from '../client/input.mjs'
import { schedule, windowMs } from '../time.mjs'

function player(length) {
  const sent = [], indicated = []
  const input = beatInput(schedule(length), action => sent.push(action), label => indicated.push(label))
  return { input, sent, indicated }
}

for (const length of ['short', 'full']) {
  const { beats, timing } = schedule(length)
  const split = timing.stocking.offsets.length
  test(length + ' accepts every millisecond between successive beats at either tempo', () => {
    for (const beat of [0, split - 2, split, beats.length - 2]) {
      const radius = windowMs(beat, length)
      const now = beats[beat], next = beats[beat + 1]
      for (let ms = now; ms < next; ms++) {
        const { input, sent } = player(length)
        input.press('up', ms)
        const immediate = ms <= now + radius || ms >= next - radius
        assert.equal(sent.length, +immediate, 'tap at ' + ms)
        input.advance(next)
        input.advance(next + 10)
        assert.equal(sent.length, 1)
        assert.equal(sent[0].beat, ms <= now + radius ? beat : beat + 1)
        assert.ok(Math.abs(sent[0].error) <= radius)
      }
    }
  })

  test(length + ' keeps one editable next action and accepts a fresh on-beat correction', () => {
    const { input, sent, indicated } = player(length)
    input.press('up', 0)
    input.press('left', 20)
    input.press('right', 200)
    input.press('use', 450)
    input.advance(500)
    assert.deepEqual(indicated, ['left','right',undefined])
    assert.deepEqual(sent, [
      {beat:0,action:'up',error:0}, {beat:1,action:'use',error:-50},
    ])
    input.press('throw', 500)
    input.advance(1010)
    assert.deepEqual(sent[2], {beat:2,action:'throw',error:10})
  })

  test(length + ' discards count-in, warning, last-beat overflow and stale inputs', () => {
    const { input, sent, indicated } = player(length)
    for (const ms of [-1, timing.warning - 1, timing.warning, ...timing.countIn,
      timing.shipping.start - 1, timing.shipping.end - 1, timing.shipping.end]) {
      input.press('left', ms)
    }
    assert.deepEqual(indicated, [])
    input.advance(timing.shipping.end)
    input.press('use', 220)
    input.advance(600)
    input.press('right', 720)
    input.confirm(2)
    input.advance(1000)
    input.press('up', 1210)
    input.clear()
    input.advance(1500)
    assert.deepEqual(sent, [])
    assert.equal(indicated.at(-1), undefined)
  })

  test(length + ' retries a late rejection once, never over a newer action or across a break', () => {
    const { input, sent } = player(length)
    input.press('up', 30)
    assert.equal(input.reject(0, 'early', 100), false)
    assert.equal(input.reject(0, 'late', 180), true)
    input.advance(500)
    assert.equal(input.reject(1, 'late', 680), false)
    input.press('left', 1000)
    input.press('right', 1010)
    assert.equal(input.reject(2, 'late', 1180), false)
    input.advance(1500)
    assert.equal(sent.at(-1).action, 'right')
    for (const last of [split - 1, beats.length - 1]) {
      input.press('use', beats[last])
      assert.equal(input.reject(last, 'late', beats[last] + 170), false)
    }
  })
}
