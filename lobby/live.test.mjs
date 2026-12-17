import test from 'node:test'
import assert from 'node:assert/strict'
import { liveLobby } from './live.mjs'

function embed() {
  const sent = [], pauses = []
  let onMessage, ms = 0
  const origin = 'https://example.test'
  const parent = { postMessage: (data, to) => { assert.equal(to, origin); sent.push(data.type) } }
  const room = liveLobby({
    location: { origin }, parent, performance: { now: () => ms },
    addEventListener: (type, fn) => { if (type === 'message') onMessage = fn },
  }, playing => pauses.push(playing))
  const send = (data, overrides = {}) => onMessage({ origin, source: parent, data, ...overrides })
  const snapshot = { type: 'lodge', online: 100, active: 24, position: 0, total: 75, waitMs: 8000 }
  return { sent, pauses, room, send, snapshot, tick: at => { ms = at; return room.view(at) } }
}

test('100 online with 24 active and a 76th queued visitor. Only the parent can grant a turn', () => {
  const { sent, pauses, room, send, snapshot, tick } = embed()
  assert.deepEqual(sent, ['lodge-ready'])
  send(snapshot, { source: {} })
  send(snapshot, { origin: 'https://elsewhere.test' })
  assert.equal(tick(0).state, 'connecting')
  send(snapshot)
  room.act('join')
  room.act('join')
  assert.deepEqual(sent, ['lodge-ready', 'queue'])
  assert.equal(tick(500).state, 'idle')
  send({ ...snapshot, total: 76, position: 76, waitMs: 80000 })
  assert.equal(tick(2000).position, 76)
  assert.equal(tick(2000).turnAt, 80500)
  assert.equal(tick(81000).state, 'queued')
  send({ type: 'playing' })
  assert.ok(tick(81001).playing)
  send({ ...snapshot, result: { round: 'abc', bells: 3 } })
  assert.equal(tick(110000).state, 'returned')
  assert.deepEqual(pauses, [true, false])
  send(snapshot)
  assert.deepEqual(tick(112000).result, { round: 'abc', bells: 3 })
})

test('live cancellation, outage and recovery cannot turn into a local rehearsal', () => {
  const { sent, room, send, snapshot, tick } = embed()
  send({ ...snapshot, position: 1 })
  room.act('leave')
  assert.equal(sent.at(-1), 'unqueue')
  send(snapshot)
  assert.equal(tick(10).state, 'idle')
  send({ type: 'disconnected' })
  assert.equal(tick(100).state, 'disconnected')
  room.act('reconnect')
  assert.deepEqual(sent.slice(-2), ['reconnect', 'lodge-ready'])
  assert.equal(tick(10000).state, 'disconnected')
  send(snapshot)
  assert.equal(tick(12000).state, 'idle')
})
