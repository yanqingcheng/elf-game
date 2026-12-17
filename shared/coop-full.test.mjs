import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createGame, maxSeats, playerView, step } from './coop.mjs'
import * as full from './full.mjs'

const solo = JSON.parse(readFileSync(new URL('full.json', import.meta.url)))
const pair = JSON.parse(readFileSync(new URL('coop-full.json', import.meta.url)))
const play = (state, ...actions) => step(state, state.beat + 1,
  actions.flatMap((action, seat) => action ? [{ seat, action }] : []))

function replay(beats = 320) {
  let state = createGame(pair.seed, pair.roster, pair.length)
  assert.equal(state.version, pair.version)
  return Array.from({ length: beats }, (_, beat) => {
    const input = pair.intents.filter(i => i.beat === beat)
    const result = step(state, beat, input)
    if (input.length > 1) assert.deepEqual(step(state, beat, input.reverse()), result)
    state = result.state
    return result
  })
}

test('one-seat Level 2 follows the full solo replay beat for beat', () => {
  let room = createGame(solo.seed, [4], 'full')
  let local = full.createGame(solo.seed)
  for (let beat = 0; beat < 320; beat++) {
    const input = solo.intents.filter(i => i.beat === beat)
    const result = step(room, beat, input.map(i => ({ ...i, seat: 4 })))
    const expected = full.step(local, beat, input)
    assert.deepEqual(result, expected)
    room = result.state
    local = expected.state
    assert.deepEqual(playerView(room, 4), full.playerView(local))
  }
  assert.equal(room.score, 10)
})

test('two elves hand off and alternate deliveries through the last beat of Level 2', () => {
  const trace = replay()
  const deliveries = []
  const ids = Array.from({ length: 24 }, (_, i) => i + 1)
  for (const { state, events } of trace) {
    const inventory = [...state.gifts, ...state.elves.map(e => e.held), ...state.shipped,
      ...state.incoming.map(i => i.gift)]
    assert.deepEqual(inventory.filter(Boolean).map(g => g.id).sort((a,b) => a - b), ids)
    for (const event of events.filter(e => e.type === 'deliver')) {
      assert.deepEqual(event.bay, full.BOARD.bays[deliveries.length % 2])
      assert.equal(event.seat, 1 - deliveries.length % 2)
      deliveries.push(state.beat)
    }
    for (const seat of pair.roster) {
      const view = playerView(state, seat)
      assert.equal(view.score, deliveries.length)
      if (state.beat < 96) assert.equal(view.sleigh, null)
      for (const gift of [...view.gifts, view.elf.held, ...view.elves.map(e => e.held)]) {
        if (gift?.paper) assert.ok(!('toy' in gift))
      }
    }
  }
  assert.deepEqual(deliveries, [98, 119, 145, 167, 189, 211, 236, 258, 280, 319])
  const view = (beat, seat) => playerView(trace[beat].state, seat)
  assert.equal(view(11, 1).gifts.find(g => g.id === 1).paper, 'red')
  assert.equal(view(13, 0).elves[1].held.id, 1)
  assert.equal(view(96, 0).sleigh.order, null)
  assert.equal(view(96, 1).sleigh.order.destination, 'London')
  for (const seat of pair.roster) {
    assert.equal(view(99, seat).incomingSleigh, true)
    assert.doesNotMatch(JSON.stringify(view(99, seat)), /Oslo/)
    assert.equal(view(319, seat).phase, 'finished')
    assert.equal(view(319, seat).incomingSleigh, false)
  }
  assert.equal(view(100, 1).sleigh.order, null)
  assert.equal(view(100, 0).sleigh.order.destination, 'Oslo')
  assert.equal(view(101, 0).sleigh.order, null)
  const { state } = trace.at(-1)
  assert.deepEqual(play(state, 'use', 'use'), { state, events: [] })
})

test('a full crew starts on free floor and can spill, recover and throw beyond the tutorial', () => {
  const seats = Array.from({ length: maxSeats }, (_, i) => i)
  const start = createGame(1, seats, 'full')
  assert.equal(new Set(start.elves.map(e => e.x + ',' + e.y)).size, maxSeats)
  for (const elf of start.elves) assert.equal(full.obstruction(start, elf), undefined)
  assert.deepEqual(createGame(1, seats, 'short'), createGame(1, seats))
  assert.throws(() => createGame(1, seats, 'unknown'), RangeError)

  const loaded = play(start, 'use', 'use').state
  const bumped = play(loaded, 'right', 'left')
  assert.equal(bumped.events.filter(e => e.type === 'bump').length, 2)
  const spills = bumped.events.filter(e => e.type === 'spill')
  assert.equal(spills.length, 2)
  assert.notDeepEqual(spills[0].to, spills[1].to)
  for (const { to } of spills) assert.ok(full.canLand(loaded, to))
  const turn = play(bumped.state, 'up', 'use').state
  const recovered = play(turn, 'use').state
  assert.deepEqual(recovered.elves.slice(0, 2).map(e => e.held.id), [1, 2])
  const zone = playerView(recovered, 0).throwZone
  assert.ok(zone.length > 0)
  const thrown = play(recovered, 'throw')
  const flight = thrown.events.find(e => e.type === 'throw')
  assert.ok(zone.some(p => p.x === flight.to.x && p.y === flight.to.y))
  assert.ok(full.canLand(recovered, flight.to))
  assert.equal(thrown.state.elves[0].held, null)
})

test('a disconnected carrier leaves a wrapped parcel the remaining elf can ship', () => {
  const { state } = replay(17).at(-1)
  const left = play(state, null, 'depart')
  assert.equal(playerView(left.state, 1), null)
  const gift = playerView(left.state, 0).gifts.find(g => g.id === 1)
  assert.equal(gift.paper, 'red')
  assert.ok(!('toy' in gift))
  let game = left.state
  for (const action of ['up', 'left', 'use', 'left', 'up']) game = play(game, action).state
  for (let beat = game.beat + 1; beat <= 96; beat++) game = step(game, beat).state
  const shipped = play(game, 'use').state
  assert.equal(shipped.score, 1)
  assert.equal(shipped.shipped[0].id, 1)
  assert.equal(playerView(shipped, 0).incomingSleigh, true)
})

test('two valid loads on the same beat fill only one ticket', () => {
  const { state } = replay(98).at(-1)
  const { id, toy } = state.gifts.pop() // Second bear from the outlet.
  Object.assign(state.elves[0], { x: 2, y: 0, facing: 'left', held: { id, toy, paper: 'red' } })
  const { state: result, events } = play(state, 'use', 'use')
  assert.deepEqual(events.map(e => e.type).sort(), ['deliver', 'reject', 'supply'])
  assert.equal(result.score, 1)
  assert.equal(result.shipped.length, 1)
  assert.equal(result.elves.filter(e => e.held?.paper === 'red').length, 1)
})

test('a crew can keep shipping from held stock or the next conveyor release', () => {
  for (const carried of [true, false]) {
    const { state } = replay(98).at(-1)
    const gift = { id: 4, toy: 'doll', paper: 'blue' }
    state.gifts = []
    state.incoming = carried ? [] : [{ beat: 104, gift }]
    if (carried) state.elves[0].held = gift
    let game = play(state, null, 'use').state
    const arrival = carried ? 100 : 106
    for (let beat = game.beat + 1; beat <= arrival; beat++) {
      assert.equal(playerView(game, 0).sleigh, null)
      game = step(game, beat).state
    }
    assert.equal(playerView(game, 0).sleigh.order.toy, 'doll')
    if (carried) {
      const turned = play(game, 'up').state
      assert.equal(play(turned, 'use').state.score, 2)
    }
  }
})
