import assert from 'node:assert/strict'
import test from 'node:test'
import { frameAt } from '../../single-player/rhythm/timeline.mjs'
import { beats, cueTiming, judge } from '../time.mjs'

test('the co-op cue opens and closes with the room window at both tempos', () => {
  for (const [beat, radius] of [[0, 90], [1, 90], [16, 72], [17, 72], [47, 72]]) {
    for (const delta of [-radius - 1, -radius, 0, radius, radius + 1]) {
      const ms = beats[beat] + delta
      const open = Math.abs(delta) <= radius && (delta >= 0 || (beat !== 0 && beat !== 16))
      assert.equal(!judge(ms).reason, open, 'tap at ' + ms)
      const options = cueTiming(ms)
      assert.equal(frameAt(ms, options).open, open, 'light at ' + ms)
      assert.equal(frameAt(ms, { ...options, usedBeat: beat }).open, false)
    }
  }
})

test('Level 2 has its own 96 + 224 playable beats, separated by a frozen warning and count-in', () => {
  for (let i = 0; i < 320; i++) {
    const ms = i < 96 ? i * 500 : 51200 + (i - 96) * 400
    const radius = i < 96 ? 90 : 72
    for (const delta of [-radius - 1, -radius, 0, radius, radius + 1]) {
      const time = ms + delta
      const open = Math.abs(delta) <= radius && (delta >= 0 || ![0, 96].includes(i))
      const hit = judge(time, 'full')
      assert.equal(!hit.reason, open, 'input at ' + time)
      if (open) assert.equal(hit.beat, i)
      const options = cueTiming(time, 'full')
      assert.equal(frameAt(time, options).open, open, 'light at ' + time)
      assert.equal(frameAt(time, { ...options, usedBeat:i }).open, false)
    }
  }
  for (const ms of [48000,50000,50400,50800,51199,140800]) {
    assert.equal(judge(ms,'full').reason, 'frozen')
  }
  assert.equal(judge(8000).reason, 'frozen')
  assert.equal(judge(8000, 'full').beat, 16)
})
