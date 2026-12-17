import test from 'node:test'
import assert from 'node:assert/strict'
import { ahead } from '../../shared/warehouse.mjs'
import { frameAt } from '../../single-player/rhythm/timeline.mjs'
import { crew } from '../client/crew.mjs'

// Observe the atlas cells and seat labels painted by the real board.
function stage(t, reduced = true) {
  const stamps = [], labels = new Map()
  let position
  const ctx = {
    createLinearGradient: () => ({ addColorStop() {} }),
    beginPath() {}, closePath() {}, roundRect() {}, ellipse() {}, arc() {},
    save() {}, restore() {}, translate(x, y) { position = {x, y} }, rotate() {}, scale() {},
    stroke() {}, fill() {}, fillRect() {}, moveTo() {}, lineTo() {},
    drawImage(sheet, sx, sy, w, h) { stamps.push([sheet, sx, sy, w, h, position]) },
    fillText(text, x, y) { labels.set(text, { x, y }) },
  }
  const canvas = { getContext: () => ctx }
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  globalThis.matchMedia = () => ({ matches: reduced })
  t.after(() => { delete globalThis.document; delete globalThis.matchMedia })
  const sheet = () => ({ naturalWidth: 1254 })
  const extras = sheet(), sprites = sheet(), poses = sheet()
  const start = length => crew(canvas, sprites, sheet(), poses, length && { length, extras })
  return { canvas, extras, sprites, poses, stamps, labels, start }
}

function view(elf, peer) {
  return { elf, elves:[elf, peer], target:ahead(elf), gifts:[], throwZone:[] }
}

test('predictions use the larger floor, its walls and its paper stations until a tutorial replay', t => {
  const { canvas, labels, start } = stage(t)
  const player = start('full')
  assert.deepEqual([canvas.width, canvas.height], [1120, 1440])
  const frame = frameAt(0, { length:'full' })
  const elf = { seat:0, x:4, y:6, facing:'right' }
  const peer = { seat:1, x:5, y:5, facing:'left' }
  player.confirm(view(elf, peer))
  player.draw(frame)
  const me = labels.get('YOU'), teammate = labels.get(2)
  player.predict({ seat:0, action:'right' })
  player.predict({ seat:1, action:'left' })
  player.draw(frame)
  assert.equal(labels.get('YOU').x, me.x + 160)
  assert.deepEqual(labels.get(2), teammate, 'gold roll blocks the teammate')
  player.confirm(view({ ...elf, x:0, y:1 }, peer))
  player.draw(frame)
  const before = labels.get('YOU')
  player.predict({ seat:0, action:'down' })
  player.draw(frame)
  assert.deepEqual(labels.get('YOU'), before, 'crate blocks the local elf')
  start()
  assert.deepEqual([canvas.width, canvas.height], [800, 960])
})

test('teammates carry each visible gift, showing the paper alone once wrapped', t => {
  const { extras, sprites, stamps, start } = stage(t)
  const player = start('full')
  const elf = { seat:0, x:3, y:7, facing:'left' }
  const peer = { seat:1, x:5, y:7, facing:'up' }
  for (const [held, sheet, x, y, h] of [
    [{ toy:'doll' }, extras, 0, 0, 414],
    [{ toy:'piano' }, extras, 418, 0, 414],
    [{ paper:'green' }, extras, 0, 415, 378],
    [{ paper:'gold' }, extras, 418, 415, 378],
    [{ toy:'bear' }, sprites, 0, 418, 418],
    [{ toy:'train' }, sprites, 418, 418, 418],
    [{ paper:'red' }, sprites, 0, 836, 418],
    [{ paper:'blue' }, sprites, 418, 836, 418],
  ]) {
    player.confirm(view(elf, { ...peer, held }))
    player.draw(frameAt(0, { length:'full' }))
    const stamp = stamps.at(-1)
    assert.equal(stamp[0], sheet)
    assert.deepEqual(stamp.slice(1, 5), [x, y, 418, h])
  }
})

test('a repeated snapshot cannot rewind a step, separate the YOU badge or extend a rejected move', t => {
  const { start, stamps, poses, labels } = stage(t, false)
  const player = start()
  const elf = { seat:0, x:2, y:3, facing:'right' }
  const state = { ...view(elf, { seat:1, x:4, y:4, facing:'up' }), beat:2 }
  const move = { seat:0, beat:3, action:'right' }
  player.confirm(state)
  player.predict(move)
  function position(ms) {
    stamps.length = 0
    player.draw(frameAt(ms))
    const x = labels.get('YOU').x + 39
    const running = stamps.find(([sheet]) => sheet === poses)
    if (running) assert.equal(x, running[5].x, 'the badge stays on the elf')
    return x
  }
  const first = position(1500)
  assert.ok(first > 400 && first < 560)
  const halfway = position(1540)
  player.confirm(state)
  assert.ok(position(1550) >= halfway, 'an older broadcast arrives before the room sees our tap')
  player.predict(move)
  assert.ok(position(1560) > halfway, 'the same pending tap was broadcast again')
  player.reject(state, 3)
  assert.equal(position(1570), 400)
  assert.equal(position(1580), 400)
  assert.equal(state.elf.x, 2)
})

test('both elves reach on the first frame with one gift still on the floor until the room decides', t => {
  const { start, stamps, poses, sprites } = stage(t, false)
  const player = start()
  const elf = { seat:0, x:1, y:3, facing:'right' }
  const peer = { seat:1, x:3, y:3, facing:'left' }
  const gift = { id:1, x:2, y:3, paper:'red' }
  const state = { ...view(elf, peer), beat:1, gifts:[gift] }
  player.confirm(state)
  for (const seat of [0,1]) player.predict({seat,beat:2,action:'use'})
  player.draw(frameAt(1000))
  const reaching = stamps.filter(([s]) => s === poses)
  assert.equal(reaching.length, 2)
  assert.ok(reaching[0][5].x > 240 && reaching[1][5].x < 560)
  const boxes = () => stamps.filter(([s,,y]) => s === sprites && y === 836)
  assert.equal(boxes().length, 1)
  assert.deepEqual(boxes()[0][5], {x:400,y:560})
  stamps.length = 0
  player.confirm({...view(elf, {...peer,held:gift}),beat:2}, [{type:'pickup',seat:1},{type:'blocked',seat:0}])
  player.draw(frameAt(1100))
  assert.equal(boxes().length, 1)
  assert.equal(boxes()[0][5].x, 560)
})

test('a throw or unwrap cannot reveal or release a parcel on prediction', t => {
  const { start, stamps, sprites } = stage(t, false)
  const peer = { seat:1, x:3, y:3, facing:'left' }
  const held = { id:1, paper:'blue' }
  for (const action of ['unwrap','throw']) {
    const player = start()
    const elf = { seat:0, x:1, y:0, facing:'down', held }
    const state = { ...view(elf, peer), beat:1 }
    player.confirm(state)
    player.predict({seat:0, beat:2, action})
    for (const ms of [1000,1090,1210]) {
      stamps.length = 0
      player.draw(frameAt(ms))
      const parcels = stamps.filter(([s,,y]) => s === sprites && y >= 418)
      assert.equal(parcels.length, 1)
      assert.deepEqual(parcels[0].slice(1,3), [418,836])
      assert.ok(parcels[0][5].y >= 39, 'keep the box inside the top edge')
    }
    assert.deepEqual(state.elf.held, held)
    assert.equal(state.gifts.length, 0)
  }
})
