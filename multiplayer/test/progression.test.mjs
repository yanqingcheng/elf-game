import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, admit, command, nextWake, snapshot } from '../server/room.mjs'
import { shift } from '../server/lodge.mjs'

test('one admission, both songs, same seats, fresh board and one combined result', () => {
  const {room,update:{tickets}} = shift(['a','b'],8,100,true)
  const {id,zero} = room.run
  assert.equal(room.run.next,'full')
  for (const [beat,action] of ['use','up','up','left','use','up','up'].entries()) {
    command(room,zero+beat*500,'a',{type:'tap',run:id,beat,action,error:0})
  }
  command(room,zero+11200,'a',{type:'tap',run:id,beat:16,action:'use',error:0})
  advance(room,zero+23900)
  assert.equal(room.game.score,1)
  assert.equal(room.game.beat,47)
  assert.equal(nextWake(room),zero+24000)
  command(room,zero+23950,'b',{type:'disconnect'})
  assert.throws(()=>admit(room,zero+23970,'extra'),/queue|started/)
  assert.ok(!advance(room,zero+24000).closed)
  assert.equal(room.run.length,'full')
  assert.equal(room.run.banked,1)
  assert.equal(room.game.score,0)
  assert.equal(room.game.beat,-1)
  assert.notEqual(room.run.id,id)
  assert.deepEqual(room.run.roster,[0,1])
  assert.equal(admit(room,zero+25900,'c',tickets.b.token).seat,1)
  const two = room.run.zero
  assert.throws(()=>command(room,two,'a',{type:'tap',run:id,beat:0,action:'up',error:0}),/stale/)
  advance(room,two+24000)
  assert.equal(snapshot(room,1).view.beat,47)
  advance(room,two+140800)
  assert.equal(room.game.beat,319)
  assert.deepEqual(advance(room,two+141050).result,{round:room.run.id,bells:1,length:'full'})
})

test('legacy browsers still get their original single song and do not see the larger map', () => {
  const {room} = shift(['a','b'],8,100)
  const end = room.run.zero+24000
  advance(room,end)
  assert.equal(room.game.phase,'finished')
  assert.equal(advance(room,end+250).result.length,'short')
})
