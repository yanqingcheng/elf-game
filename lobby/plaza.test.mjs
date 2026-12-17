import test from 'node:test'
import assert from 'node:assert/strict'
import { arrivals, floorPoint, landmarks, moveOnFloor, normalise, position, spawn } from './plaza.mjs'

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

test('every landmark is reachable from every spawn with no single-frame jumps', () => {
  for (let i=0; i<100; i++) {
    for (const coords of Object.values(landmarks)) {
      let p = spawn(i)
      const target = floorPoint(...coords)
      for (let frame=0; frame<300; frame++) {
        const dx = target.x - p.x, dy = target.y - p.y
        if (Math.hypot(dx,dy) < .01) break
        const k = Math.min(1,16 / Math.hypot(dx,dy))
        const next = moveOnFloor(p, dx*k, dy*k)
        assert.ok(Math.hypot(next.x-p.x,next.y-p.y) <= 16.001)
        p = next
      }
      assert.ok(Math.hypot(target.x-p.x,target.y-p.y)<.01, JSON.stringify({i,p,target}))
    }
  }
})
