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

function play(actions) {
  const intents = actions.split(' ').flatMap((action, beat) => action === '-' ? [] : [{ action, beat }])
  return replay({ ...win, intents })
}

test('a wrong parcel stays wrapped until the elf unwraps and returns to a bench', () => {
  const trace = play('use up up right use use up - - - - - - - - - use unwrap use down left use up use')
  assert.equal(trace[5].events[0].reason, 'wrapped')
  assert.deepEqual(trace[16].events, [
    { type: 'phase', phase: 'shipping' }, { type: 'arrive' }, { type: 'reject' },
  ])
  assert.deepEqual(playerView(trace[16].state).elf.held, { id: 1, shape: 'box', paper: 'blue' })
  assert.equal(playerView(trace[17].state).elf.held.toy, 'bear')
  assert.equal(trace[18].events[0].type, 'reject')
  assert.equal(trace[23].state.score, 1)
  const wrongToy = play('right use up up left use up - - - - - - - - - use')
  assert.deepEqual(wrongToy[16].events, trace[16].events)
  assert.equal(wrongToy[47].state.score, 0)
})

test('blocking the outlet preserves a parcel and queued gifts arrive in order', () => {
  const trace = play('use up up left use up down down use - - - - - - - - - - - - - - - - use')
  const floor = playerView(trace[8].state).gifts.find(g => g.id === 1)
  assert.deepEqual(floor, { x: 2, y: 4, id: 1, shape: 'box', paper: 'red' })
  assert.equal(trace[24].state.incoming[0].gift.id, 3)
  assert.deepEqual(trace[25].events, [{ type: 'pickup' }, { type: 'supply' }])
  assert.equal(trace[25].state.elf.held.id, 1)
  assert.equal(trace[25].state.gifts.at(-1).id, 3)
  for (const { state } of trace) {
    const inventory = [...state.gifts, state.elf.held, ...state.incoming.map(i => i.gift), ...state.shipped]
    assert.deepEqual(inventory.filter(Boolean).map(g => g.id).sort(), [1, 2, 3, 4, 5])
  }
})

test('a seeded throw clears an obstacle without exposing the toy, a wall keeps it in hand', () => {
  const route = 'use up up left use throw'
  const trace = play(route)
  assert.deepEqual(play(route), trace)
  const [flight] = trace[5].events
  assert.equal(flight.type, 'throw')
  assert.deepEqual(flight.from, { x: 2, y: 2 })
  assert.equal(flight.to.x, 0)
  assert.ok(playerView(trace[4].state).throwZone.some(p => p.x === flight.to.x && p.y === flight.to.y))
  const landed = playerView(trace[5].state).gifts.find(g => g.id === 1)
  assert.deepEqual(landed, { ...flight.to, id: 1, shape: 'box', paper: 'red' })
  const wall = play('use left left throw')
  assert.equal(wall[3].events[0].reason, 'no-landing')
  assert.deepEqual(wall[3].state.elf, wall[2].state.elf)
})

test('a drop cannot seal the last approach to a gift in a corner', () => {
  const start = createGame()
  start.elf = { x: 0, y: 2, facing: 'up', held: start.incoming.shift().gift }
  Object.assign(start.gifts[0], { x: 0, y: 0 })
  Object.assign(start.gifts[1], { x: 1, y: 0 })
  const result = step(start, 0, [{ action: 'use' }])
  assert.equal(result.events[0].reason, 'unsafe')
  assert.deepEqual(result.state.elf, start.elf)
})
