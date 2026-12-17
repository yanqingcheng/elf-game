import test from 'node:test'
import assert from 'node:assert/strict'
import { newRoom, admit, command, advance, nextWake, snapshot } from '../server/room.mjs'
import { beats } from '../time.mjs'
import { createService } from '../server/socket.mjs'
import { pair } from './pair.mjs'

function round() {
  const room = newRoom('test', 0, 2)
  const a = admit(room, 0, 'a')
  admit(room, 0, 'b')
  assert.throws(() => admit(room,0,'c'), /full/)
  assert.throws(() => command(room,0,'b',{type:'start'}), /host/)
  for (const id of ['a','b']) command(room,0,id,{type:'ready'})
  command(room,0,'a',{type:'start'})
  return { room, a, tap:{ type:'tap', run:room.run.id, action:'use', beat:0, error:0 } }
}

test('a peer step precedes the deadline, input is bound to one active seat and run', () => {
  const {room,tap} = round()
  const t = room.run.zero
  assert.throws(() => command(room,t,'a',{...tap,run:'stale'}),/stale/)
  assert.throws(() => command(room,t,'a',{...tap,action:'depart'}),/invalid/)
  assert.throws(() => command(room,t,'a',{...tap,error:-1}),/miss/)
  assert.equal(command(room,t,'a',{ ...tap,seat:1 }).intent.seat,0)
  assert.throws(() => command(room,t,'a',tap),/duplicate/)
  assert.equal(room.game.beat,-1)
  assert.equal(nextWake(room),t+160)
  assert.equal(command(room,t+25,'b',tap).events.length,2)
  assert.equal(room.game.beat,0)
  assert.throws(() => command(room,t+31,'b',tap),/late/)
  advance(room,t+beats.at(-1)+160)
  assert.equal(room.game.beat,47)
  assert.equal(room.replay.length,2)
  for (const field of ['key','token','seed','rng','incoming','connection']) {
    assert.ok(!JSON.stringify(snapshot(room,0)).includes('"' + field + '"'))
  }
})

test('one reconnect credential, grace expiry frees the carrier’s gift exactly once', () => {
  const {room,a,tap} = round()
  const t = room.run.zero
  command(room,t,'a',tap)
  advance(room,t+160)
  command(room,t+200,'a',{type:'disconnect'})
  assert.throws(() => admit(room,t+210,'c'),/started/)
  assert.equal(admit(room,t+250,'c',a.token).seat,0)
  assert.throws(() => admit(room,t+350,'d',a.token),/already/)
  assert.throws(() => command(room,t+350,'a',tap), /connected/)
  command(room,t+500,'c',{type:'disconnect'})
  advance(room,t+9000)
  advance(room,t+12500)
  assert.equal(room.game.gifts.filter(g=>g.id===1).length,1)
  assert.equal(room.replay.filter(i=>i.action==='depart').length,1)
})

test('two real sockets join, start, move and idle', async t => {
  const server = createService()
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
  t.after(() => server.close())
  const host = '127.0.0.1:' + server.address().port
  await pair('ws://' + host + '/api/ws','http://' + host)
})
