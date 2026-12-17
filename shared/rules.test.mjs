import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { RULES_VERSION, createGame, playerView, step } from './rules.mjs'

const win = JSON.parse(readFileSync(new URL('win.json', import.meta.url)))

function replay({ version, seed, intents }) {
  assert.equal(version, RULES_VERSION)
  let state = createGame(seed)
  return Array.from({ length: 48 }, (_, beat) => {
    const snapshot = structuredClone(state)
    const result = step(state, beat, intents.filter(intent => intent.beat === beat))
    assert.deepEqual(state, snapshot, 'the previous beat changed')
    state = result.state
    return result
  })
}

test('the saved run shows an order, ships exactly once and starts fresh', () => {
  const trace = replay(win)
  assert.deepEqual(replay(win), trace)
  const view = beat => playerView(trace[beat].state)
  assert.equal(view(0).elf.held.toy, 'bear')
  assert.equal(view(15).sleigh, null)
  assert.equal(view(15).elf.held.paper, 'red')
  assert.equal('toy' in view(15).elf.held, false)
  assert.deepEqual(view(16).elf, view(15).elf)
  assert.equal(view(16).sleigh.remaining, 32)
  assert.equal(view(16).sleigh.order.toy, 'bear')
  assert.equal(view(16).sleigh.order.paper, 'red')
  assert.equal(view(20).elf.held, null)
  assert.equal(view(20).sleigh, null)
  assert.equal(view(47).score, 1)
  assert.equal(view(47).phase, 'finished')
  assert.equal(trace.flatMap(r => r.events).filter(e => e.type === 'deliver').length, 1)
  const reset = playerView(createGame(win.seed))
  assert.equal(reset.score, 0)
  assert.equal(reset.beat, -1)
  assert.equal(reset.gifts.length, 2)
})

test('one action per beat, including a blocked turn, with no skipping or rewinding', () => {
  const { state, events } = step(createGame(), 0, [{ action: 'right' }, { action: 'use' }])
  assert.deepEqual(state.elf, { x: 2, y: 4, facing: 'right', held: null })
  assert.deepEqual(events, [{ type: 'blocked', reason: 'gift' }])
  assert.deepEqual(step(state, 0, [{ action: 'use' }]), { state, events: [] })
  assert.throws(() => step(state, 2), RangeError)
  assert.equal(step(state, 1, [{ action: 'use' }]).state.elf.held.toy, 'train')
})

test('arrival is public, the request only shows beside the bay', () => {
  const trace = replay({ ...win, intents: [] })
  assert.equal(trace[16].events.some(event => event.type === 'arrive'), true)
  assert.equal(playerView(trace[16].state).sleigh.order, null)
  const away = step(replay(win)[16].state, 17, [{ action: 'down' }])
  assert.equal(playerView(away.state).sleigh.order, null)
  assert.equal(trace[47].state.score, 0)
})

test('delivery on the final playable beat counts exactly once', () => {
  const intents = [...win.intents.slice(0, -1), { beat: 47, action: 'use' }]
  const { state, events } = replay({ ...win, intents })[47]
  assert.equal(state.score, 1)
  assert.equal(events.at(-1).phase, 'finished')
  assert.deepEqual(step(state, 48, [{ action: 'use' }]), { state, events: [] })
})
