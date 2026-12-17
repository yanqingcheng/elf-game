import test from 'node:test'
import assert from 'node:assert/strict'
import { createRound, createExample } from './round.mjs'
import { frameAt } from './rhythm/timeline.mjs'

test('the example earns both bells through normal actions even across dropped frames', () => {
  for (const interval of [16, 733, 24000]) {
    const game = createExample()
    let bells = 0
    for (let ms = 0; ms <= 24000; ms = Math.min(ms + interval, 24000)) {
      const { view, events } = game.frame(frameAt(ms))
      bells += events.filter(e => e.type === 'deliver').length
      if (ms === 24000) {
        assert.equal(view.score, 2)
        assert.equal(bells, 2)
        break
      }
    }
  }
})

test('the landing appears once at contact, while a late loading tap still works', () => {
  const round = createRound(1)
  ;['use', 'up', 'up', 'left', 'use', 'up'].forEach((action, i) => round.act(i, action))
  assert.equal(round.frame(frameAt(11199)).view.sleigh, null)
  const first = round.frame(frameAt(11200))
  assert.equal(first.view.sleigh.order.destination, 'London')
  assert.equal(first.events.filter(e => e.type === 'arrive').length, 1)
  assert.equal(round.frame(frameAt(11248)).events.length, 0)
  assert.equal(round.act(16, 'use').type, 'deliver')
  assert.equal(round.frame(frameAt(11289)).view.score, 1)
  assert.equal(round.frame(frameAt(11291)).events.length, 0)
  assert.equal(round.frame(frameAt(11999)).view.sleigh, null)
  assert.equal(round.frame(frameAt(12000)).view.sleigh.order.destination, 'Oslo')
  assert.equal(round.frame(frameAt(12091)).events.length, 0)
})

test('the conveyor never displays an uncommitted box, including after a late move', () => {
  const round = createRound(1)
  round.act(0, 'up')
  assert.equal(round.frame(frameAt(4000)).view.gifts.length, 2)
  round.act(8, 'down')
  assert.equal(round.frame(frameAt(4091)).view.gifts.length, 2)
  round.act(9, 'up')
  const release = round.frame(frameAt(4512))
  assert.equal(release.view.gifts.length, 3)
  assert.equal(release.events.filter(e => e.type === 'supply').length, 1)
  assert.equal(round.frame(frameAt(4593)).events.length, 0)
})

test('the last order stays visible until the final tap closes', () => {
  const round = createRound(1)
  ;['use', 'up', 'up', 'left', 'use', 'up'].forEach((action, i) => round.act(i, action))
  assert.equal(round.frame(frameAt(23690)).view.sleigh.order.toy, 'bear')
  round.act(47, 'use')
  assert.equal(round.frame(frameAt(24000)).view.score, 1)
})
