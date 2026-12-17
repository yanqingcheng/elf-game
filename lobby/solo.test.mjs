import assert from 'node:assert/strict'
import test from 'node:test'
import { soloLobby } from './solo.mjs'
import { wardrobe } from './progress.mjs'
import { hitSign, signPost } from './sign.mjs'

function memoryStorage() {
  const map = new Map()
  return {
    getItem: key => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, String(value)),
  }
}

test('soloLobby launches shifts locally and ignores untrusted parent messages', () => {
  const sent = [], pauses = []
  let onMessage
  const origin = 'https://shipmas.test'
  const parent = { postMessage: (msg, to) => { assert.equal(to, origin); sent.push(msg) } }
  const host = {
    location: { origin, href: origin + '/lobby/?solo=1' },
    parent,
    localStorage: memoryStorage(),
    sessionStorage: memoryStorage(),
    addEventListener: (type, fn) => { if (type === 'message') onMessage = fn },
  }
  const room = soloLobby(host, playing => pauses.push(playing))
  assert.equal(room.view().solo, true)
  assert.equal(room.view().state, 'idle')

  room.ready(1)
  assert.deepEqual(sent.at(-1), { type: 'lodge-ready', outfit: 1 })

  room.launch({ level: 'short' })
  assert.deepEqual(sent.at(-1), { type: 'play', level: 'short' })
  assert.equal(room.view().playing, true)

  // Untrusted origin is ignored.
  onMessage({ origin: 'https://evil.test', source: parent, data: { type: 'returned', result: { round: 'x', bells: 99 } } })
  assert.equal(room.view().playing, true)

  // Trusted return resumes the lodge with updated best scores and result.
  onMessage({
    origin, source: parent,
    data: { type: 'returned', result: { round: 'r1', bells: 3 }, best: { short: 3, full: 0 }, unlocked: true },
  })
  assert.equal(room.view().playing, false)
  assert.equal(room.view().state, 'returned')
  assert.deepEqual(room.view().result, { round: 'r1', bells: 3 })
  assert.equal(room.view().unlocked, true)
  assert.deepEqual(pauses, [true, false])
})

test('solo wardrobe migrates live save once and reload syncs cross-window awards', t => {
  const store = memoryStorage()
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })

  store.setItem('shipmas-lobby-live-v1', JSON.stringify({ outfit: 1, bells: 4, jingled: true, finishedShift: true, lastRound: 'evt' }))
  const lodgeSide = wardrobe({ solo: true })
  assert.equal(lodgeSide.bells, 4)
  assert.equal(lodgeSide.outfit, 1)
  assert.equal(lodgeSide.unlocked(2), true)

  // Parent window awards two consecutive shifts while the lodge is paused.
  const parentSide = wardrobe({ solo: true })
  assert.equal(parentSide.award({ round: 'r1', bells: 2 }), true)
  assert.equal(parentSide.award({ round: 'r1', bells: 2 }), false)
  assert.equal(parentSide.award({ round: 'r2', bells: 3 }), true)
  assert.equal(parentSide.bells, 9)

  // Lodge reloads and does not overwrite or double-count.
  lodgeSide.reload()
  assert.equal(lodgeSide.bells, 9)
  assert.equal(lodgeSide.award({ round: 'r2', bells: 3 }), false)
  assert.equal(lodgeSide.bells, 9)
})

test('hitSign covers the wooden signpost and excludes nearby open snow', () => {
  assert.equal(hitSign(signPost.x, signPost.y - 120), true)
  assert.equal(hitSign(1500, 1530), false)
  assert.equal(hitSign(1500, 560), false)
})
