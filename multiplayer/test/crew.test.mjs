import test from 'node:test'
import assert from 'node:assert/strict'
import { ahead } from '../../shared/warehouse.mjs'
import { frameAt } from '../../single-player/rhythm/timeline.mjs'
import { crew } from '../client/crew.mjs'

// Observe the atlas cells and seat labels painted by the real board.
function stage(t) {
  const stamps = [], labels = new Map()
  const ctx = {
    createLinearGradient: () => ({ addColorStop() {} }),
    beginPath() {}, closePath() {}, roundRect() {}, ellipse() {}, arc() {},
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    stroke() {}, fill() {}, fillRect() {}, moveTo() {}, lineTo() {},
    drawImage(sheet, sx, sy, w, h) { stamps.push([sheet, sx, sy, w, h]) },
    fillText(text, x, y) { labels.set(text, { x, y }) },
  }
  const canvas = { getContext: () => ctx }
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  globalThis.matchMedia = () => ({ matches: true })
  t.after(() => { delete globalThis.document; delete globalThis.matchMedia })
  const sheet = () => ({ naturalWidth: 1254 })
  const extras = sheet(), sprites = sheet()
  const start = length => crew(canvas, sprites, sheet(), sheet(), length && { length, extras })
  return { canvas, extras, sprites, stamps, labels, start }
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
    assert.deepEqual(stamp.slice(1), [x, y, 418, h])
  }
})
