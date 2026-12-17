import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { RULES_VERSION, createGame, playerView, step } from './dispatch.mjs'

const run = JSON.parse(readFileSync(new URL('dispatch.json', import.meta.url)))

function replay(intents = run.intents) {
  assert.equal(run.version, RULES_VERSION)
  let state = createGame(run.seed)
  return Array.from({ length: 48 }, (_, beat) => {
    const previous = structuredClone(state)
    const result = step(state, beat, intents.filter(intent => intent.beat === beat))
    assert.deepEqual(state, previous)
    state = result.state
    return result
  })
}

test('three deliveries earn three bells on the same short clock', () => {
  const trace = replay()
  assert.deepEqual(replay(), trace)
  const beats = type => trace.filter(r => r.events.some(e => e.type === type)).map(r => r.state.beat)
  assert.deepEqual(beats('arrive'), [16, 22, 35])
  assert.deepEqual(beats('deliver'), [20, 33, 45])
  assert.deepEqual(trace[47].state.shipped.map(g => g.id), [1, 2, 3])
  const view = beat => playerView(trace[beat].state)
  assert.equal(view(20).score, 1)
  assert.equal(view(33).score, 2)
  assert.equal(view(47).score, 3)
  assert.equal(view(47).phase, 'finished')
  assert.equal(view(33).incomingSleigh, true)
  assert.doesNotMatch(JSON.stringify(view(34)), /Paris/)
  assert.deepEqual(view(35).sleigh.order, { destination:'Paris', quantity:1, toy:'bear', paper:'red' })
  assert.equal(view(38).sleigh.order, null)
  assert.equal(view(45).incomingSleigh, false)
  assert.equal(playerView(createGame(run.seed)).score, 0)
})

test('two deliveries still count if the last request goes unfilled or cannot fit', () => {
  for (const beat of [33, 36, 47]) {
    const trace = replay([...run.intents.filter(i => i.beat < 33), { beat, action: 'use' }])
    assert.equal(trace[beat].state.score, 2)
    assert.equal(playerView(trace[beat].state).incomingSleigh, beat === 33)
    assert.equal(trace[47].state.score, 2)
  }
})

test('the gap announces only an arrival, and walking away hides the second request', () => {
  const trace = replay()
  const view = beat => playerView(trace[beat].state)
  assert.equal(view(15).incomingSleigh, false)
  for (const beat of [20, 21]) {
    assert.equal(view(beat).incomingSleigh, true)
    assert.equal(view(beat).sleigh, null)
    assert.doesNotMatch(JSON.stringify(view(beat)), /Oslo/)
  }
  assert.equal(view(22).incomingSleigh, false)
  assert.equal(view(22).sleigh.remaining, 26)
  assert.deepEqual(view(22).sleigh.order, { destination: 'Oslo', quantity: 1, toy: 'train', paper: 'blue' })
  assert.equal(view(23).sleigh.order, null)
  assert.deepEqual(view(29).elf.held, { id: 2, paper: 'blue', shape: 'box' })
  assert.deepEqual(step(trace[22].state, 22), { state: trace[22].state, events: [] })
})

function firstDelivery(beat) {
  return [...run.intents.filter(i => i.beat < 20), { beat, action: 'use' }]
}

test('a late sleigh can take a nearer gift, with two beats spare for misses', () => {
  const actions = 'down down use up right use up use'.split(' ')
  const trace = replay([...firstDelivery(35), ...actions.map((action, i) => ({ beat: 40 + i, action }))])
  assert.equal(playerView(trace[37].state).sleigh?.order?.toy, 'bear')
  assert.equal(trace[47].state.score, 2)
  assert.deepEqual(trace[47].events, [{ type: 'deliver' }, { type: 'phase', phase: 'finished' }])
})

test('late first loads still score, with no promise of an impossible second run', () => {
  for (let beat = 36; beat <= 47; beat++) {
    const trace = replay(firstDelivery(beat))
    assert.equal(trace[beat].state.score, 1)
    for (const { state, events } of trace.slice(beat)) {
      assert.equal(playerView(state).incomingSleigh, false)
      assert.equal(playerView(state).sleigh, null)
      assert.ok(!events.some(e => e.type === 'arrive'))
    }
  }
})

test('preparing the right paper beside the bay buys a later second sleigh', () => {
  function prepare(turn) {
    const route = `right use up up ${turn} use up right use left down down left down use up use right up up`
    return replay([
      ...route.split(' ').map((action, beat) => ({ beat, action })),
      { beat: 38, action: 'use' },
      ...'right use left up use'.split(' ').map((action, i) => ({ beat: 43 + i, action })),
    ])
  }
  const blue = prepare('right')
  const red = prepare('left')
  assert.equal(playerView(blue[38].state).incomingSleigh, true)
  assert.equal(playerView(red[38].state).incomingSleigh, false)
  assert.equal(blue[47].state.score, 2)
  assert.equal(red[47].state.score, 1)
  assert.deepEqual(playerView(red[47].state).elf.held, { id: 2, paper: 'red', shape: 'box' })
})
