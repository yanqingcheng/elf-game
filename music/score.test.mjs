import test from 'node:test'
import assert from 'node:assert/strict'
import { score } from './score.mjs'
import { giftMix } from './player.mjs'

test('Sugar Plum takes two steps per quarter, Trepak takes one, including the repeat', () => {
  const { events } = score('short')
  // Follow the lead through instrument changes. An octave-up answer is a gift.
  const notes = events.filter(e => e.part === 'backing' && e.key >= 72 && e.voice !== 'block')
  const first = (start, count) => notes.filter(e => e.time >= start)
    .slice(0, count).map(e => [Math.round(e.time * 1000) - start * 1000, e.key])
  assert.deepEqual(first(0, 5), [[500, 79], [750, 76], [1000, 79], [1500, 78], [2000, 75]])
  for (const start of [11.2, 17.6]) {
    assert.deepEqual(first(start, 6), [[0, 79], [200, 79], [300, 78], [400, 79], [600, 79], [800, 76]])
  }
})

test('only the two count-ins and 48 game steps have the boot pulse', () => {
  const kickMs = score().events.filter(e => e.voice === 'kick').map(e => Math.round(1000 * e.time))
  assert.deepEqual(kickMs, [
    -1500, -1000, -500, ...Array.from({ length: 16 }, (_, i) => 500 * i),
    10000, 10400, 10800, ...Array.from({ length: 32 }, (_, i) => 11200 + 400 * i),
  ])
})

test('a carried box, a pile, and a delivered gift only contribute their public appearance', () => {
  const elf = { x: 0, y: 0 }
  const box = { shape: 'box', paper: 'red', x: 1.5, y: 0 }
  const red = giftMix({ ...elf, held: box }, [])
  assert.equal(red.brass, 1)
  assert.deepEqual(red, giftMix({ ...elf, held: { ...box, id: 81, toy: 'train' } }, []))
  assert.deepEqual(red, giftMix(elf, Array(100).fill(box)))
  assert.equal(giftMix(elf, [box]).brass, .5)
  assert.deepEqual(giftMix(elf, [{ ...box, x: 3 }]), giftMix(elf, []))
  assert.equal(giftMix(elf, []).brass, 0)
})

test('the full arrangement holds all 320 steps and both count-ins on the game clock', () => {
  const { timing, duration, events, parts } = score('full')
  assert.equal(timing.warning, 48000)
  assert.equal(timing.shipping.start, 51200)
  assert.equal(timing.shipping.end, 140800)
  assert.equal(duration, 142)
  const pulses = events.filter(e => e.voice === 'kick').map(e => Math.round(1000 * e.time))
  assert.deepEqual(pulses, [
    -1500, -1000, -500, ...timing.stocking.offsets, 50000, 50400, 50800, ...timing.shipping.offsets,
  ])
  for (const part of parts) {
    const live = events.filter(e => e.part === part)
    assert.ok(live.some(e => e.time >= 0 && e.time < 8), part + ' missing at the opening')
    assert.ok(live.some(e => e.time >= 140.4 && e.time < 140.8), part + ' missing the final chord')
  }
})
