import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { BOARD, RULES_VERSION, canLand, createGame, obstruction, playerView, step } from './full.mjs'

const run = JSON.parse(readFileSync(new URL('full.json', import.meta.url)))
function replay(intents = run.intents) {
  const taps = new Map(intents.map(intent => [intent.beat, intent]))
  let state = createGame(run.seed)
  assert.equal(state.version, run.version)
  assert.equal(state.version, RULES_VERSION)
  return Array.from({ length: 320 }, (_, beat) => {
    const result = step(state, beat, taps.has(beat) ? [taps.get(beat)] : [])
    state = result.state
    return result
  })
}

test('the full replay alternates bays through the last downbeat and preserves every gift', () => {
  const trace = replay()
  assert.deepEqual(replay(), trace)
  const loads = []
  const supply = []
  for (const { state, events } of trace) {
    const inventory = [...state.gifts, state.elf.held, ...state.shipped, ...state.incoming.map(i => i.gift)]
    assert.deepEqual(inventory.filter(Boolean).map(g => g.id).sort((a,b) => a-b),
      Array.from({ length: 24 }, (_, i) => i + 1))
    for (const event of events) {
      if (event.type === 'supply') supply.push(state.beat)
      if (event.type === 'deliver') {
        assert.deepEqual(event.bay, BOARD.bays[loads.length % 2])
        loads.push(state.beat)
      }
    }
    assert.equal(state.score, loads.length)
  }
  assert.deepEqual(loads, [98, 123, 145, 167, 189, 211, 236, 258, 280, 319])
  assert.equal(supply[0], 8)
  assert.ok(supply.at(-1) > 280)
  const { state, events } = trace[319]
  assert.deepEqual(events.at(-1), { type: 'phase', phase: 'finished' })
  assert.equal(playerView(state).incomingSleigh, false)
  assert.deepEqual(step(state, 320, [{ action: 'use' }]), { state, events: [] })
  assert.equal(playerView(createGame(run.seed)).score, 0)
})

test('the break, approach and departure expose only the current nearby ticket', () => {
  const trace = replay()
  const view = beat => playerView(trace[beat].state)
  assert.equal(view(95).sleigh, null)
  assert.equal(view(95).phase, 'stocking')
  assert.deepEqual(view(95).elf.held, { id: 1, shape: 'box', paper: 'red' })
  assert.deepEqual(view(96).sleigh, {
    bay: { x: 1, y: 0 }, remaining: 224,
    order: { toy: 'bear', paper: 'red', quantity: 1, destination: 'London' },
  })
  for (const beat of [98, 99]) {
    assert.equal(view(beat).incomingSleigh, true)
    assert.equal(view(beat).sleigh, null)
    assert.doesNotMatch(JSON.stringify(view(beat)), /Oslo/)
  }
  assert.deepEqual(view(100).sleigh, { bay: { x: 5, y: 0 }, remaining: 220, order: null })
  assert.equal(view(104).sleigh.order.toy, 'doll')
  assert.equal(view(105).sleigh.order, null)
  assert.deepEqual(view(116).elf.held, { id: 4, shape: 'box', paper: 'blue' })
  assert.deepEqual(step(trace[100].state, 100), { state: trace[100].state, events: [] })
})

test('the inactive bay refuses even a correct parcel, and the last beat still counts', () => {
  const intents = run.intents.filter(i => i.beat < 96)
  const walk = 'right right right right up use left left left left up'
  const trace = replay([...intents, ...walk.split(' ').map((action, i) => ({ beat: 96 + i, action })),
    { beat: 319, action: 'use' }])
  assert.deepEqual(trace[101].events, [{ type: 'reject' }])
  assert.equal(trace[101].state.score, 0)
  assert.equal(playerView(trace[101].state).sleigh.order, null)
  assert.deepEqual(playerView(trace[101].state).elf.held, { id: 1, shape: 'box', paper: 'red' })
  assert.equal(trace[319].state.score, 1)
  assert.equal(playerView(trace[319].state).incomingSleigh, false)
})

test('full-board throws and placements respect crates, stations, both bays and the outlet', () => {
  const state = createGame()
  for (const point of [...BOARD.walls, ...BOARD.bays, ...BOARD.stations, BOARD.factory]) {
    assert.ok(obstruction(state, point))
    assert.equal(canLand(state, point), false)
  }
  const trace = replay([{ beat: 0, action: 'use' }, { beat: 1, action: 'up' }, { beat: 2, action: 'throw' }])
  const options = playerView(trace[1].state).throwZone
  const [flight] = trace[2].events
  assert.equal(flight.type, 'throw')
  assert.ok(options.some(p => p.x === flight.to.x && p.y === flight.to.y))
  assert.ok(options.every(p => canLand(trace[1].state, p)))
  assert.equal(trace[319].state.incoming[0].gift.id, 6)
})
