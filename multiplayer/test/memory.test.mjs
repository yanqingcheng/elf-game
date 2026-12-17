import test from 'node:test'
import assert from 'node:assert/strict'
import { memoryStore } from '../server/memory.mjs'
import { admit, command, newRoom } from '../server/room.mjs'

test('an abandoned room holds capacity only until its last reconnect deadline', async t => {
  let now = 100
  t.mock.method(Date, 'now', () => now)
  const store = memoryStore(1)
  store.subscribe(() => {})
  const create = id => store.change(id, (_, at) => {
    const room = newRoom(id, at)
    const result = admit(room, at, id)
    return { room, result, update: {} }
  }, true)
  const disconnect = id => store.change('host', (room, at) => ({
    room, update: command(room, at, id, { type: 'disconnect' }),
  }))

  const { result } = await create('host')
  await disconnect('host')
  now += 7999
  await assert.rejects(create('other'), /busy/)
  await store.change('host', (room, at) => {
    admit(room, at, 'back', result.token)
    return { room, update: {} }
  })
  now += 9000
  await assert.rejects(create('other'), /busy/)
  await disconnect('back')
  now += 8000
  await create('other')
  assert.equal(await store.read('host'), undefined)
})
