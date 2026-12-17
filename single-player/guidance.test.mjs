import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, playerView, step } from '../shared/rules.mjs'
import { controls, response, mission } from './guidance.mjs'

function play(seed = 1) {
  let state = createGame(seed)
  function press(action) {
    const result = step(state, state.beat + 1, action ? [{ action }] : [])
    state = result.state
    const view = playerView(state)
    return { view, hint: controls(view), reply: response(view, action, result.events) }
  }
  return press
}

test('a turn toward paper is useful, a wall is an obstruction', () => {
  const press = play()
  assert.equal(controls(playerView(createGame(1))).use, 'Take')
  press('use')
  press('up')
  assert.equal(press('up').hint.use, 'Place')
  const turn = press('left')
  assert.equal(turn.hint.use, 'Wrap')
  assert.equal(turn.reply.type, 'turn')
  assert.match(turn.reply.text, /red stripes/i)
  assert.equal(press('use').hint.available, false)
  assert.match(press('use').reply.text, /unwrap/i)
  press('up')
  press('left')
  press('left')
  assert.equal(press('left').reply.type, 'blocked')
})

test('a wrapped gift leads to the arch, and the belt explains where toys come from', () => {
  const press = play()
  assert.match(mission(press('down').view), /belt/i)
  for (const a of ['left', 'use', 'up', 'up', 'left']) press(a)
  assert.match(mission(press('use').view), /arch/i)
  assert.match(mission(press('up').view), /wait/i)
})

test('empty bay, arrival, refusal and successful load give different cues', () => {
  const press = play()
  for (const a of ['use', 'up', 'up', 'left', 'use', 'up']) press(a)
  const early = press('use')
  assert.equal(early.hint.available, false)
  assert.notEqual(early.hint.use, 'Load')
  assert.match(early.reply.text, /no sleigh|wait/i)
  for (let i = 7; i < 16; i++) press()
  assert.equal(press().hint.use, 'Load')
  const success = press('use')
  assert.equal(success.view.score, 1)
  assert.equal(success.reply.type, 'deliver')
  assert.equal(success.hint.available, false)
})

test('all cues match for look-alike parcels, even when only one would be accepted', () => {
  const press = play()
  for (const a of ['use', 'up', 'up', 'right', 'use', 'up']) press(a)
  for (let i = 6; i < 16; i++) press()
  const { view, reply } = press('use')
  assert.equal(reply.type, 'reject')
  assert.doesNotMatch(reply.text, /bear|train|dots|stripes/i)
  assert.equal(view.elf.held.paper, 'blue')
  const other = structuredClone(view)
  other.elf.held.id = 2
  assert.deepEqual(controls(view), controls(other))
  assert.equal(controls(view).canThrow, false)
  assert.equal(controls(view).use, 'Load')
  assert.equal(press('unwrap').hint.available, false)
})

test('a queued gift, a station, the conveyor and a floor are distinct to non-visual players', () => {
  const press = play()
  const gift = press('left')
  assert.match(gift.hint.ahead, /bear/)
  assert.equal(gift.reply.type, 'turn')
  assert.equal(gift.hint.canThrow, false)
  assert.match(press('down').hint.ahead, /conveyor/)
  assert.match(press('up').hint.ahead, /floor/)
  press('up')
  assert.match(press('right').hint.ahead, /blue dots/)
})
