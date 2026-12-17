import test from 'node:test'
import assert from 'node:assert/strict'
import { spectatorFrame, spectators } from '../server/spectators.mjs'

function sample() {
  return {
    id: 'private-id', replay: ['secret'], audience: true, seats: [{ token:'token' }],
    run: { id:'run-id', length:'full', roster:[0,1], zero:87 },
    game: {
      beat:6, phase:'stocking', score:3, seed:1, incoming:[{ toy:'piano' }],
      order:{ destination:'hidden-order' }, nextSleigh:{ order:{} }, bay:{x:5,y:0},
      elves:[{x:1,y:2,facing:'left',seat:7,held:{id:42,toy:'bear',paper:'green'}}],
      gifts:[{id:37, x:3,y:4,toy:'doll',paper:'red'},{id:85,x:5,y:5,toy:'train',paper:null}],
    },
  }
}

test('only public board art crosses the spectator boundary, including wrapped gifts in hand', () => {
  const room = sample()
  assert.equal(spectatorFrame({...room,audience:false}), null)
  assert.deepEqual(spectatorFrame(room), {
    type:'spectator', length:'full', phase:'stocking', beat:6, bells:3,
    elves:[{x:1,y:2,facing:'left',held:'green'}],
    gifts:[{x:3,y:4,art:'red'},{x:5,y:5,art:'train'}], sleigh:null,
  })
  room.game.phase = 'shipping'
  assert.deepEqual(spectatorFrame(room).sleigh, {x:5,y:0})
  room.game.order = null
  assert.equal(spectatorFrame(room).sleigh, null)
})

test('one delayed feed follows a public run and stops on admission, exit, or closure', t => {
  t.mock.timers.enable({ apis:['Date','setInterval'], now:10000 })
  const a = {inLodge:true}, b = {inLodge:true}, sent = []
  const feed = spectators((ws, frame) => sent.push([ws, frame.phase, frame.beat]))
  const room = sample()
  feed.watch({inLodge:false}, true)
  feed.watch(a, true)
  feed.watch(a, true)
  feed.observe({...room,audience:false}, {})
  t.mock.timers.tick(1500)
  assert.deepEqual(sent, [[a,'waiting',undefined]])
  feed.observe(room, {})
  feed.observe(room, { intent:{} })
  feed.observe({ ...room, id:'other-room', run:{id:'other'}, game:{...room.game,beat:7} }, {})
  feed.watch(b, true)
  t.mock.timers.tick(999)
  assert.equal(sent.length,2)
  t.mock.timers.tick(1)
  assert.deepEqual(sent.slice(2), [[a,'stocking',6],[b,'stocking',6]])
  room.game.beat++
  feed.observe(room, {})
  a.inLodge = false
  feed.watch(a, false)
  t.mock.timers.tick(1000)
  assert.equal(sent.length, 5)
  assert.deepEqual(sent.at(-1), [b,'stocking',7])
  room.run = {id:'second',length:'full',banked:3}
  room.game.beat = -1
  room.game.score = 0
  feed.observe(room, {})
  t.mock.timers.tick(1000)
  assert.deepEqual(sent.at(-1), [b,'ready',-1])
  assert.equal(spectatorFrame(room).bells, 3)
  feed.observe(room, {closed:true})
  t.mock.timers.tick(1000)
  assert.equal(sent.at(-1)[1], 'waiting')
  feed.observe(room, {})
  feed.watch(b, false)
  feed.watch(b, true)
  t.mock.timers.tick(2000)
  assert.equal(sent.at(-1)[1], 'waiting')
  feed.watch(b, false)
})
