import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { admit, advance, command, newRoom, nextWake, snapshot } from '../server/room.mjs'
import { createGame } from '../../shared/coop.mjs'
import { shift } from '../server/lodge.mjs'

const replay = JSON.parse(readFileSync(new URL('../../shared/coop-full.json', import.meta.url)))
const tFor = beat => beat < 96 ? beat * 500 : 51200 + (beat - 96) * 400
function crew() {
  const room = newRoom('pair', 0, 2)
  const seats = ['a','b'].map(id => admit(room, 0, id))
  return {room, seats}
}
function ready(room, now, both = true) {
  command(room, now, 'a', {type:'ready', full:true})
  command(room, now, 'b', both ? {type:'ready', full:true} : {type:'ready'})
}
function start(room, now, both = true) {
  command(room, now, 'a', {type:'start', full:both, tutorial:true})
  return room.run.zero
}

test('old private clients can replay, a modern crew starts both levels with a single command', () => {
  const {room} = crew()
  ready(room,0,false)
  assert.throws(() => start(room, 0), /refresh|update/i)
  const short = start(room,0,false)
  delete room.run.length // A live room created before the update.
  advance(room,short+24000)
  assert.equal(room.game.beat,47)
  assert.throws(() => start(room,short+24000), /waiting/i)
  ready(room,short+24000)
  const one = start(room,short+24000)
  const first = room.run.id
  advance(room,one+23800)
  assert.throws(()=>admit(room,one+23900,'extra'),/started/)
  assert.throws(()=>start(room,one+23900),/already/i)
  advance(room,one+24000)
  const full = room.run.zero
  assert.notEqual(first,room.run.id)
  assert.deepEqual(room.run.roster, [0,1])
  assert.equal(room.run.length, 'full')
  assert.equal(room.game.beat,-1)
  assert.throws(() => command(room,full,'a',{type:'tap',run:first,beat:0,action:'use',error:0}), /stale/)
  advance(room,full+24000)
  assert.equal(room.game.phase,'stocking')
  assert.throws(() => start(room,full+24000), /already/i)
  advance(room,full+140600)
  assert.equal(room.game.phase,'finished')
  ready(room,full+140620)
  assert.throws(() => start(room,full+140620),/already/i)
  start(room,full+140800)
  assert.equal(room.game.gifts.length,2)
  assert.equal(room.game.score,0)
  assert.deepEqual(room.replay,[])
})

test('a Level 2 pair hands off a hidden parcel, sees private orders, and both score on beat 319', () => {
  const { room } = crew()
  ready(room, 0)
  advance(room, start(room, 0) + 24000)
  const zero = room.run.zero
  // The live second level chooses a fresh seed. Replay a known shift here.
  room.game = createGame(replay.seed, room.run.roster,'full')
  assert.equal(room.run.version,replay.version)
  assert.equal(room.run.length,replay.length)
  const deliveries = []
  for (let beat=0;beat<320;beat++) {
    const ms=zero+tFor(beat)
    assert.equal(nextWake(room),ms+160)
    const events=[]
    for (const intent of replay.intents.filter(i => i.beat === beat)) {
      const update=command(room,ms+35,intent.seat ? 'b':'a',{...intent, type:'tap',run:room.run.id,error:20})
      events.push(...update.events ?? [])
    }
    events.push(...advance(room,ms+160).events ?? [])
    for (const e of events) if (e.type==='deliver') deliveries.push([beat,e.seat,e.bay.x])
    const a=snapshot(room,0), b=snapshot(room,1)
    assert.equal(a.view.beat,beat)
    assert.deepEqual(a.view.elves,b.view.elves)
    assert.equal(a.view.score,b.view.score)
    if (beat===13) {
      assert.equal(a.view.elves[1].held.paper,'red')
      assert.equal('toy' in a.view.elves[1].held, false)
    }
    if (beat===95) {
      assert.equal(a.view.sleigh,null)
      assert.equal(a.view.phase,'stocking')
      assert.throws(()=>command(room,zero+51000,'b',{type:'tap',run:room.run.id,beat:96,error:0,action:'use'}), /early/)
    }
    if (beat===96) {
      assert.equal(b.view.sleigh.order.destination,'London')
      assert.equal(a.view.sleigh.order,null)
    }
    if (beat===100) {
      assert.equal(a.view.sleigh.order.destination,'Oslo')
      assert.equal(b.view.sleigh.order,null)
    }
  }
  assert.deepEqual(deliveries.slice(0,2), [[98,1,1],[119,0,5]])
  assert.equal(deliveries.at(-1)[0],319)
  assert.equal(room.game.score,10)
  assert.equal(room.game.phase,'finished')
  assert.equal(room.replay.length,replay.intents.length)
})

test('a rejoin after the short cutoff restores the full run and the lodge waits through the last note', () => {
  const {room,update:{tickets}}=shift(['a','b'],8,100,true)
  advance(room,room.run.zero+24000)
  const {id,zero}=room.run
  assert.equal(room.run.length,'full')
  advance(room,zero+51000)
  assert.equal(room.game.beat,95)
  assert.throws(()=>command(room,zero+51200,'a',{type:'tap',run:id,beat:96,action:'use',error:-1}), /miss/)
  command(room,zero+60000,'b',{type:'disconnect'})
  admit(room,zero+62200,'c',tickets.b.token)
  const back=snapshot(room,1)
  assert.equal(back.run.id,id)
  assert.equal(back.run.length,'full')
  assert.ok(back.view.beat>=96)
  assert.throws(()=>command(room,zero+62500,'a',{type:'tap',run:id,beat:320,action:'use',error:0}), /invalid/)
  advance(room,zero+140800)
  assert.equal(nextWake(room),zero+141050)
  assert.ok(!advance(room,zero+141049).closed)
  assert.deepEqual(advance(room,zero+141050).result,{round:id,bells:0,length:'full'})
})
