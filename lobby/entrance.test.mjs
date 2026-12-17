import test from 'node:test'
import assert from 'node:assert/strict'
import { canJoin, entersDoor, onRug } from './entrance.mjs'
import { floorPoint, landmarks, spawn } from './plaza.mjs'

test('the door takes deliberate foot and map arrivals, never a spawn, crossing or idle return', () => {
  const rug = floorPoint(...landmarks.door)
  for (let i = 0; i < 100; i++) assert.equal(onRug(spawn(i)), false)
  assert.equal(entersDoor(false, rug, floorPoint(1500, 100)), true)
  assert.equal(entersDoor(false, {x:1340,y:593}, rug), true)
  assert.equal(entersDoor(false, {x:1500,y:600}, rug), false)
  assert.equal(entersDoor(false, rug, floorPoint(...landmarks.shop)), false)
  assert.equal(entersDoor(true, rug, rug), false)
  assert.equal(entersDoor(false, rug, null), false)
})
test('the door only joins, even if tapped twice or while leaving', () => {
  for (const state of ['idle','returned']) {
    assert.ok(canJoin({state}))
    for (const pending of ['join','leave','reconnect']) assert.ok(!canJoin({state,pending}))
    assert.ok(!canJoin({state, playing:true}))
  }
  for (const state of ['queued','connecting','disconnected','admitted']) assert.ok(!canJoin({state}))
})
