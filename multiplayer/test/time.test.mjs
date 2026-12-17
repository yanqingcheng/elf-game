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
