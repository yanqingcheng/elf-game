import test from 'node:test'
import assert from 'node:assert/strict'
import { createRhythm } from './index.mjs'
import { frameAt, judgeAt, openingMs, soloTiming } from './timeline.mjs'

test('the gold ring and solo input agree, including the new edges at both tempos', () => {
  for (const at of [500, 11600, 23600]) {
    for (const offset of [-131, -130, -100, 0, 110, 165, 166]) {
      const hit = offset >= -130 && offset <= 165
      assert.equal(judgeAt(at + offset, soloTiming).accepted, hit)
      assert.equal(frameAt(at + offset, soloTiming).open, hit)
    }
  }
  for (const ms of [-1, 8000, 11199, 24000]) {
    assert.equal(judgeAt(ms, soloTiming).reason, 'frozen')
  }
})

test('a late pickup and an early step both register, once each, without waiting for contact', async t => {
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const rhythm = createRhythm(soloTiming)
  await rhythm.start()
  now = openingMs + 160
  assert.equal(rhythm.frame().open, true)
  assert.equal(rhythm.judge(now).beat, 0)
  assert.equal(rhythm.judge(now).reason, 'used')
  now = openingMs + 370
  assert.equal(rhythm.frame().open, true)
  assert.equal(rhythm.judge(now).beat, 1)
  assert.equal(rhythm.frame().open, false)
  rhythm.stop()
})
