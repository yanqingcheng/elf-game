import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { memoryStore } from '../server/memory.mjs'
import { createService } from '../server/socket.mjs'
import { connect } from './pair.mjs'

test('a Leave followed immediately by closing the tab releases the last seat', async t => {
  const store = memoryStore(1)
  const server = createService({ store })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const host = '127.0.0.1:' + server.address().port
  async function open() {
    const client = await connect('ws://' + host + '/api/ws', 'http://' + host)
    t.after(() => client.ws.terminate())
    client.send('create')
    return { ...client, ...await client.until(m => m.type === 'welcome') }
  }
  const first = await open()
  const closed = once(first.ws, 'close')
  first.send('leave')
  first.ws.close()
  await closed
  const next = await open()
  assert.notEqual(next.room, first.room)
  assert.equal(await store.read(first.room), undefined)

  // A connection lost without Leave still gets the normal reconnect window.
  const lost = once(next.ws, 'close')
  next.ws.close()
  await lost
  const back = await connect('ws://' + host + '/api/ws', 'http://' + host)
  t.after(() => back.ws.terminate())
  back.send('join', { room:next.room, token:next.token })
  assert.equal((await back.until(m => m.type === 'welcome')).seat, next.seat)
})
