import test from 'node:test'
import assert from 'node:assert/strict'
import { arrivals, floorPoint, normalise, position, spawn } from './plaza.mjs'

test('100 simultaneous arrivals have separate, walkable spawn points', () => {
  const people = Array.from({length: 100}, (_, i) => ({id:'elf'+i}))
  const batch = arrivals(people)
  assert.equal(batch.size, 100)
  const spots = [...batch.values()]
  for (const [i, p] of spots.entries()) {
    assert.deepEqual(p, floorPoint(p.x,p.y))
    for (const q of spots.slice(i+1)) assert.ok(Math.hypot(p.x-q.x,p.y-q.y) > 80)
    const [x,y] = normalise(p)
    assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1)
    const remote = position(x,y)
    assert.ok(Math.hypot(p.x-remote.x,p.y-remote.y) < 2)
  }
})

test('a late arrival avoids an idle elf, even if the other elf is first to leave', () => {
  const [x,y] = normalise(spawn(0))
  const batch = arrivals([{ id:'late' }, { id:'another' }, { id:'here', x, y }])
  assert.deepEqual([...batch.values()], [spawn(1), spawn(2)])
})
