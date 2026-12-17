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

test('three staggered shifts of eight never share a seat or award another room’s result', () => {
  const hall = createRehearsal({ full: true })
  const idle = hall.view(0)
  assert.equal(idle.rooms.length, 3)
  assert.deepEqual(idle.rooms.map(room => room.roster.length), [8, 8, 8])
  assert.equal(new Set(idle.rooms.flatMap(room => room.roster)).size, 24)
  const tick = idle.nextStart
  const late = hall.act('join', tick - 1)
  assert.equal(late.position, 9)
  assert.equal(late.turnAt, 2 * tick)
  assert.equal(hall.view(tick).position, 1)
  const shift = hall.view(late.turnAt)
  assert.equal(shift.state, 'admitted')
  assert.equal(shift.room, 1)
  assert.equal(shift.endsAt, 5 * tick)
  for (const time of [3 * tick, 4 * tick, 5 * tick - 1]) {
    const other = hall.view(time)
    assert.equal(other.state, 'admitted')
    assert.deepEqual(other.roster, shift.roster)
    assert.equal(other.result, null)
    assert.equal(new Set(other.rooms.flatMap(room => room.roster)).size, 24)
  }
  const back = hall.view(shift.endsAt)
  assert.equal(back.state, 'returned')
  assert.equal(back.result.round, shift.round)
})

test('disconnect, rejoin another room and finish only that new shift', () => {
  const hall = createRehearsal({ full: true })
  const { turnAt } = hall.act('join', 0)
  const first = hall.view(turnAt)
  hall.act('disconnect', turnAt + 10)
  hall.act('reconnect', turnAt + 20)
  const second = hall.view(hall.act('join', turnAt + 30).turnAt)
  assert.notEqual(second.room, first.room)
  assert.equal(hall.view(first.endsAt).state, 'admitted')
  assert.equal(hall.view(second.endsAt).result.round, second.round)
})

test('changing presentation priority is reversible and never moves anyone already inside', () => {
  const hall = createRehearsal({ full: true })
  const { nextStart } = hall.view(0)
  const queued = hall.act('join', nextStart - 1)
  const first = hall.act('demo', nextStart - 1)
  assert.equal(first.position, 1)
  assert.equal(first.turnAt, nextStart)
  assert.deepEqual(first.rooms, queued.rooms)
  assert.deepEqual(hall.act('demo', nextStart - 1), queued)
})

test('the first free turn is honoured even when the browser skips intermediate frames', () => {
  for (const full of [true, false]) {
    for (const demo of [true, false]) {
      const hall = createRehearsal({ full, demo })
      const { nextStart, rooms } = hall.view(0)
      for (let i = 0; i < 20; i++) {
        const at = (i * 5 + .45 + (i % 2) * .4) * nextStart
        const wait = hall.act('join', at)
        assert.equal(hall.view(wait.turnAt - 1).state, 'queued')
        const inside = hall.view(wait.turnAt)
        assert.equal(inside.state, 'admitted')
        assert.equal(inside.endsAt, wait.turnAt + rooms.length * nextStart)
        assert.equal(hall.view(inside.endsAt + 5).result.round, inside.round)
      }
    }
  }
})

test('100 elves share the same line and the 76th visitor reaches the tenth staggered start', () => {
  const hall = createRehearsal({ crowd: true })
  const first = hall.act('join', 0)
  assert.equal(first.position, 76)
  assert.equal(first.guests.length, 75)
  assert.equal(first.turnAt, 80000)
  for (let i = 0; i < 10; i++) {
    const view = hall.view(i * 8000)
    assert.equal(view.position, 76 - 8 * i)
    assert.equal(new Set([...view.guests, ...view.rooms.flatMap(r => r.roster), 'You']).size, 100)
  }
  assert.equal(hall.view(first.turnAt).state, 'admitted')
  assert.equal(hall.view(first.turnAt + 24000).state, 'returned')
})
