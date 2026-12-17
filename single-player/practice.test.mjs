import test from 'node:test'
import assert from 'node:assert/strict'
import { createPractice } from './practice.mjs'

test('the practice route waits, teaches one action at a time, then ships once', () => {
  const lesson = createPractice()
  for (const [index, action] of ['use','up','up','left','use','up','use'].entries()) {
    const before = lesson.frame()
    assert.equal(before.step, index + 1)
    assert.equal(before.action, action)
    assert.equal(lesson.act('down'), false)
    assert.deepEqual(lesson.frame().view, before.view)
    if (index === 6) assert.equal(before.view.sleigh.order.destination, 'London')
    else assert.equal(before.view.sleigh, null)
    assert.equal(lesson.act(action), true)
  }
  const end = lesson.frame()
  assert.equal(end.view.score, 1)
  assert.equal(end.action, null)
  assert.equal(lesson.act('use'), false)
  assert.equal(lesson.frame().events.length, 0)
  assert.equal(createPractice().frame().view.score, 0)
})
