import assert from 'node:assert/strict'
import test from 'node:test'
import { wardrobe } from './progress.mjs'

test('finishing a shift unlocks Snow Queen even without a bell and survives a reload', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let save = null
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: () => save,
    setItem: (_, value) => { save = value },
  } })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })

  const player = wardrobe()
  player.ring()
  assert.equal(player.unlocked(2), false)
  player.award({ round: 'first', bells: 0 })
  assert.equal(player.unlocked(2), true)
  player.wear(2)
  assert.equal(wardrobe().outfit, 2)
  assert.equal(wardrobe().bells, 0)

  // Before zero-bell shifts were possible, a bell was proof of completion.
  save = JSON.stringify({ outfit: 2, bells: 1, jingled: false })
  assert.equal(wardrobe().outfit, 2)
})

test('local rewards stay in rehearsal, and a repeated live result pays only once across reloads', t => {
  const saves = new Map()
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => saves.get(key) ?? null,
    setItem: (key, value) => saves.set(key, value),
  } })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  const practice = wardrobe()
  practice.ring()
  practice.wear(1)
  practice.award({ round: 1, bells: 3 })
  const live = wardrobe({ live:true })
  assert.equal(live.bells, 0)
  assert.equal(live.outfit, 0)
  assert.equal(live.unlocked(1), false)
  const result = { round:'abc', bells:2 }
  live.award(result)
  const again = wardrobe({ live:true })
  again.award(result)
  assert.equal(again.bells, 2)
  assert.equal(wardrobe().bells, 3)
  assert.equal(wardrobe().outfit, 1)
})
