import test from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'
import { spectator } from './watch.mjs'

const game = { type:'spectator', phase:'stocking', length:'short', elves:[{}, {}], bells:0 }

function embed(load) {
  const nodes = {}, listeners = {}, sent = []
  const $ = id => nodes[id] ??= { hidden:true, focus() {} }
  const origin = 'https://example.test'
  const parent = { postMessage(data, target) {
    assert.equal(target, origin)
    sent.push(data)
  } }
  const host = { parent, location:{origin}, addEventListener(type,fn) { listeners[type] = fn } }
  const watch = spectator(host, $, () => {}, load)
  const send = (data, overrides) => listeners.message({ data, origin, source:parent, ...overrides })
  return { $, watch, sent, send }
}

test('the spectator feed is opt-in, gateway-gated, and closes on admission without touching the queue', async () => {
  const drawn = []
  const { $, watch, sent, send } = embed(async () => ({ draw:frame => drawn.push(frame), stop() {} }))
  const ready = {type:'lodge',spectate:true}
  send(ready,{source:{}})
  send(ready,{origin:'https://elsewhere.test'})
  send({type:'lodge'})
  assert.equal($('spectate').hidden, true)
  send(ready)
  assert.equal($('spectate').hidden, false)
  $('spectate').onclick()
  send(game)
  await setImmediate()
  assert.equal(watch.active, true)
  assert.equal($('floor').inert, true)
  send({type:'playing'})
  send(game)
  assert.equal(watch.active, false)
  assert.equal($('floor').inert, false)
  assert.deepEqual(drawn, [game])
  assert.deepEqual(sent, [{type:'spectate',active:true}])
})

test('a broken board keeps the retry message through updates and reopens on the latest frame', async () => {
  let attempts = 0
  const { $, sent, send } = embed(async () => {
    if (!attempts++) throw new Error('missing image')
    return { draw() {}, stop() {} }
  })
  send({type:'lodge',spectate:true})
  $('spectate').onclick()
  await setImmediate()
  send(game)
  send({...game, length:'full', bells:2})
  assert.match($('standbyText').textContent, /try again/)
  $('back').onclick()
  $('spectate').onclick()
  send({...game, length:'full', bells:2})
  await setImmediate()
  assert.equal($('broadcast').hidden, false)
  assert.match($('watchTitle').textContent, /Level 2/)
  assert.match($('watchScore').textContent, /2 bells/)
  assert.deepEqual(sent.map(m => m.active), [true,false,true])
})
