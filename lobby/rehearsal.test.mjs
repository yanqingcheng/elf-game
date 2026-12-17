import test from 'node:test'
import assert from 'node:assert/strict'
import { createRehearsal, admit } from './rehearsal.mjs'

test('fill from the front, reserving only seats the demo team actually uses', () => {
  const line = ['Hazel', 'Pip', 'You', 'Dot']
  assert.deepEqual(admit(line, 2), ['Hazel', 'Pip'])
  assert.deepEqual(admit(line, 2, ['You', 'Dot']), ['You', 'Hazel'])
  assert.deepEqual(admit(line, 2, ['Away']), ['Hazel', 'Pip'])
  assert.deepEqual(admit(['Pip'], 2, ['Away']), ['Pip'])
  assert.deepEqual(line, ['Hazel', 'Pip', 'You', 'Dot'])
})

test('a full shift turns over, carries a result back once and never opts you in again', () => {
  const room = createRehearsal()
  const idle = room.view(0)
  assert.equal(idle.state, 'idle')
  assert.equal(idle.roster.length, idle.capacity)
  const queued = room.act('join', 1)
  assert.equal(queued.state, 'queued')
  assert.equal(queued.position, 2)
  assert.equal(queued.turnAt, idle.nextStart)
  assert.deepEqual(room.act('join', 2).queue, queued.queue)
  assert.deepEqual(room.view(idle.nextStart - 1).roster, idle.roster)

  const shift = room.view(queued.turnAt)
  assert.equal(shift.state, 'admitted')
  assert.deepEqual(shift.roster, [idle.queue[0], 'You'])
  assert.deepEqual(room.act('join', shift.nextStart - 1).roster, shift.roster)
  const back = room.view(shift.nextStart)
  assert.equal(back.state, 'returned')
  assert.equal(back.result.round, shift.round)
  assert.ok(back.result.bells > 0)
  assert.ok(!back.queue.includes('You') && !back.roster.includes('You'))
  assert.deepEqual(room.view(shift.nextStart * 5).result, back.result)
  assert.equal(room.act('join', shift.nextStart * 5).state, 'queued')
})

test('an idle visitor stays out. Joining a packed queue waits one more shift or can cancel', () => {
  const room = createRehearsal()
  const { nextStart } = room.view(0)
  const later = 4 * nextStart - 1
  const idle = room.view(later)
  assert.equal(idle.state, 'idle')
  assert.equal(idle.result, null)
  const joined = room.act('join', later)
  assert.equal(joined.position, 3)
  assert.equal(joined.turnAt, 5 * nextStart)
  assert.equal(room.view(4 * nextStart).position, 1)
  assert.equal(room.act('leave', joined.turnAt - 1).state, 'idle')
  assert.equal(room.view(joined.turnAt).state, 'idle')
})

test('demo admission is opt-in and takes one seat on the next shift only', () => {
  const room = createRehearsal({ demo: true })
  const { nextStart } = room.view(0)
  const queued = room.act('join', nextStart - 1)
  assert.equal(queued.position, 1)
  assert.deepEqual(room.view(nextStart).roster, ['You', queued.queue[1]])
  const back = room.view(2 * nextStart)
  assert.equal(back.roster.length, back.capacity)
  assert.ok(!back.roster.includes('You'))
})

test('disconnect surrenders a place, and reconnect never resumes or earns a missed shift', () => {
  const room = createRehearsal()
  const { turnAt } = room.act('join', 0)
  assert.equal(room.act('disconnect', 1).state, 'disconnected')
  assert.ok(!room.act('join', 2).queue.includes('You'))
  assert.equal(room.view(turnAt).state, 'disconnected')
  assert.equal(room.act('reconnect', turnAt).state, 'idle')
  const next = room.act('join', turnAt)
  const started = room.view(next.turnAt)
  assert.equal(started.state, 'admitted')
  room.act('disconnect', next.turnAt + 1)
  const after = room.act('reconnect', next.turnAt + 2)
  assert.equal(after.state, 'idle')
  assert.deepEqual(after.roster, started.roster, 'never substitute mid-round')
  const back = room.view(started.nextStart)
  assert.ok(!back.roster.includes('You'))
  assert.equal(back.result, null)
})

test('resolve the boundary before a same-time input, even after a long frame', () => {
  const room = createRehearsal()
  const { nextStart } = room.view(0)
  const late = room.act('join', nextStart)
  assert.equal(late.turnAt, nextStart * 2)
  assert.equal(room.act('leave', late.turnAt).state, 'admitted')
  assert.equal(room.view(nextStart * 100).result.round, 3)
})
