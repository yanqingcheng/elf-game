import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as solo from './rules.mjs'
import { createGame, playerView, step } from './coop.mjs'

const win = JSON.parse(readFileSync(new URL('win.json', import.meta.url)))
const play = (state, ...actions) => step(state, state.beat + 1,
  actions.flatMap((action, seat) => action ? [{ seat, action }] : []))

test('the room reproduces every solo beat, including idle, without changing outcomes', () => {
  let game = createGame(win.seed, [0]), local = solo.createGame(win.seed)
  for (let beat = 0; beat < 48; beat++) {
    const input = win.intents.filter(i => i.beat === beat)
    const result = step(game, beat, input.map(i => ({ ...i, seat: 0 })))
    const expected = solo.step(local, beat, input)
    game = result.state
    local = expected.state
    assert.deepEqual(game, local)
    assert.deepEqual(result.events, expected.events)
  }
})

test('one elf stocks a wrapped gift, the other loads it, both earn one bell', () => {
  const host = 'use up up left use up down use up left'.split(' ')
  const guest = 'up left'.split(' ')
  Object.assign(guest, { 8:'use', 9:'left', 10:'up', 11:'up', 16:'use' })
  let game = createGame(1, [0, 1])
  for (let beat = 0; beat < 48; beat++) {
    game = play(game, host[beat], guest[beat]).state
    if (beat === 7) {
      const gift = playerView(game, 1).gifts.find(g => g.id === 1)
      assert.equal(gift.paper, 'red')
      assert.ok(!('toy' in gift))
    }
    if (beat === 8) {
      const parcel = playerView(game, 0).elves[1].held
      assert.equal(parcel.paper, 'red')
      assert.ok(!('toy' in parcel))
    }
    if (beat === 15) assert.equal(playerView(game, 1).sleigh, null)
    if (beat === 16) assert.equal(game.score, 1)
  }
  assert.deepEqual(game.shipped.map(g => g.id), [1])
  for (const seat of [0,1]) assert.equal(playerView(game, seat).score, 1)
})

function fixture(points) {
  const state = createGame(1, points.map((_,i) => i))
  state.gifts = []
  state.elves = points.map(([x,y,facing = 'right'], seat) => ({
    seat, x, y, facing, held: { id: seat + 10, toy: seat ? 'bear' : 'train', paper:'red' },
  }))
  return state
}

test('swaps, three-way contests and blocked chains bump every carrier once', () => {
  for (const [points, actions] of [
    [[[1,3],[2,3]], ['right','left']],
    [[[1,3],[2,4],[3,3]], ['right','up','left']],
    [[[0,3],[1,3],[2,3],[3,3]], ['right','right','right',null]],
  ]) {
    const start = fixture(points)
    const result = play(start, ...actions)
    const { state, events } = result
    assert.deepEqual(state.elves.map(e => [e.x,e.y]), points)
    assert.equal(events.filter(e => e.type === 'bump').length, points.length)
    assert.ok(state.elves.every(e => !e.held))
    assert.equal(new Set(state.gifts.map(g => g.x + ',' + g.y)).size, points.length)
    assert.ok(state.gifts.every(g => g.paper === 'red'))
    assert.ok(playerView(state, 0).gifts.every(g => !('toy' in g)))
    const reverse = actions.flatMap((action,seat) => action ? [{action,seat}] : []).reverse()
    assert.deepEqual(step(start, 0, reverse), result)
  }
})

test('follow a departing elf without dropping, and never place on a teammate', () => {
  const start = fixture([[0,3],[1,3]])
  const {state} = play(start,'right','right')
  assert.deepEqual(state.elves.map(e => e.x), [1,2])
  assert.ok(play(state,'use').state.elves[0].held)
})

test('blocked actions retain the attempted verb so a failed throw cannot look like a turn', () => {
  const start = createGame(1, [0, 1])
  for (const [action, reason] of [['left', 'gift'], ['throw', 'empty'], ['unwrap', 'bare']]) {
    const { events } = play(start, action)
    const blocked = events.find(e => e.seat === 0 && e.type === 'blocked')
    assert.equal(blocked.reason, reason)
    assert.equal(blocked.action, action)
  }
  const full = play(start, 'use').state
  const facingGift = play(full, 'right').state
  const blocked = play(facingGift, 'use').events[0]
  assert.equal(blocked.reason, 'gift')
  assert.equal(blocked.action, 'use')
})

test('same-beat pickup rotates and cannot duplicate the prize', () => {
  for (const beat of [0,1]) {
    const start = fixture([[1,3],[3,3,'left']])
    start.beat = beat - 1
    start.elves.forEach(e => { e.held = null })
    start.gifts.push({id:9,toy:'bear',paper:'blue',x:2,y:3})
    const {state} = play(start,'use','use')
    assert.equal(state.elves[beat].held.id, 9)
    assert.equal(state.elves[1-beat].held, null)
    assert.deepEqual(state.gifts, [])
  }
})
