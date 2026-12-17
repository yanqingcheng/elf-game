import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as full from '../shared/full.mjs'
import { controls, mission } from './guidance.mjs'
import { createRound, createExample } from './round.mjs'
import { frameAt, soloTiming } from './rhythm/timeline.mjs'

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

test('Level 2 previews each landing once and accepts a tenth load at the last late edge', () => {
  const { seed, intents } = JSON.parse(readFileSync(new URL('../shared/full.json', import.meta.url)))
  const actions = new Map(intents.map(({ beat, action }) => [beat, action]))
  const round = createRound(seed, full)
  const frame = ms => round.frame(frameAt(ms, { ...soloTiming, length: 'full' }))
  const bays = []
  for (let beat = 0; beat < 320; beat++) {
    const ms = beat < 96 ? beat * 500 : 51200 + (beat - 96) * 400
    const { view, events } = frame(ms)
    for (const event of events) {
      if (event.type === 'arrive') bays.push(event.bay.x)
    }
    if (beat === 100) {
      assert.equal(view.sleigh.order, null)
      assert.match(mission(view, full), /right arch/i)
      assert.equal(controls(view, full).use, 'Empty')
    }
    const action = actions.get(beat)
    if (!action) continue
    const late = frame(ms + soloTiming.lateMs)
    assert.equal(late.events.length, 0)
    if (action === 'use' && controls(late.view, full).use === 'Load') {
      assert.ok(late.view.sleigh.order)
      assert.equal(round.act(beat, action).type, 'deliver')
    } else round.act(beat, action)
  }
  assert.deepEqual(bays, [1, 5, 1, 5, 1, 5, 1, 5, 1, 5])
  assert.equal(frame(140800).view.score, 10)
})
