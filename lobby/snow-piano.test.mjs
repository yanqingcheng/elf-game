import test from 'node:test'
import assert from 'node:assert/strict'
import { snowPiano } from './snow-piano.mjs'
import { landmarks } from './plaza.mjs'

function player() {
  const heard = []
  const piano = snowPiano((...notes) => heard.push(notes))
  let ms = 0
  function walk(x, y = 1770) {
    piano.step(ms += 60, { x, y })
  }
  return { heard, walk, piano }
}

test('the walk from the centre to the warehouse stays silent', () => {
  const { walk, heard } = player()
  const [x, door] = landmarks.door
  for (let y = 1530; y >= door; y -= 10) walk(x, y)
  assert.deepEqual(heard, [])
})

test('crossing the keys at walking speed plays each once and earns a flourish both ways', () => {
  const { walk, heard } = player()
  // On a 390px phone, tapping the first note at 22%, 79% leaves feet at y=1822.
  for (let x = 1100; x <= 1900; x += 62) walk(x, 1822)
  for (let frame = 0; frame < 30; frame++) walk(1900)
  for (let x = 1900; x >= 1100; x -= 62) walk(x)
  assert.deepEqual(heard.map(notes => notes[0]), [79, 81, 83, 86, 88, 88, 86, 83, 81, 79])
  assert.deepEqual(heard.flatMap((notes, i) => notes.length > 1 ? [i] : []), [4, 9])
})

test('standing still stays quiet, stepping back replays a note, and reset clears stars', () => {
  const { walk, heard, piano } = player()
  for (let frame = 0; frame < 100; frame++) walk(1500, 1895)
  walk(1500, 2000)
  walk(1500, 1895)
  assert.deepEqual(heard, [[83], [83]])
  piano.reset()
  for (const x of [1220, 1360, 1640, 1780]) walk(x)
  assert.ok(heard.every(notes => notes.length === 1))
  walk(1500)
  assert.ok(heard.at(-1).length > 1)
})
