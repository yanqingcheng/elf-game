import { rate } from './kit.mjs'
import { renderer } from './render.mjs'
import { score } from './score.mjs'

// Use only the public view. Wrapping switches to the visible wrapping paper.
// Changing the contents or the identity of an indistinguishable box does nothing.
const colours = { red: 'brass', blue: 'chimes', green: 'strings', gold: 'arcade' }
const toys = { train: 'chimes', bear: 'brass', doll: 'strings', piano: 'arcade' }
const shapes = { long: 'chimes', round: 'brass', tall: 'strings', square: 'arcade' }

export function giftMix(elf, gifts, radius = 3) {
  if (!(radius > 0)) throw new RangeError('Hearing radius must be positive')
  const mix = { chimes: 0, brass: 0, strings: 0, arcade: 0 }
  function add(gift, distance) {
    const voice = gift.paper ? colours[gift.paper] : toys[gift.toy]
    const key = voice ?? shapes[gift.shape] ?? 'chimes'
    const near = Math.max(0, 1 - distance / radius)
    mix[key] = Math.min(1, mix[key] + near * near * (3 - 2 * near))
  }
  if (elf.held) add(elf.held, 0)
  for (const gift of gifts) add(gift, Math.hypot(gift.x - elf.x, gift.y - elf.y))
  return mix
}

// All audio times here use AudioContext seconds. One gain per part, independent
// of the number of gifts. Rendering continues behind every closed fader.
export function createMusic(context, { length = 'short', tempi, destination = context.destination } = {}) {
  const piece = score(length, tempi)
  const faders = {}
  for (const part of piece.parts) {
    const node = context.createGain()
    node.gain.value = part === 'backing' ? 1 : 0
    node.connect(destination)
    faders[part] = node
  }

  function setMix(mix) {
    for (const part of piece.parts) {
      if (part === 'backing') continue
      const value = mix[part] ?? 0
      if (!Number.isFinite(value)) throw new TypeError('Bad level for ' + part)
      const gain = faders[part].gain
      gain.setTargetAtTime(Math.max(0, Math.min(1, value)), context.currentTime, .032)
    }
  }

  function setGifts(elf, gifts, radius) {
    const mix = giftMix(elf, gifts, radius)
    if (length === 'short') {
      mix.chimes += mix.arcade
      mix.brass += mix.strings
    }
    setMix(mix)
  }

  let timer, zero
  const active = new Set()
  function stop() {
    clearTimeout(timer)
    for (const node of active) {
      node.stop()
      node.disconnect()
    }
    active.clear()
    for (const part of piece.parts) {
      if (part === 'backing') continue
      const gain = faders[part].gain
      gain.cancelScheduledValues(0)
      gain.setValueAtTime(0, context.currentTime)
    }
    zero = undefined
  }

  function start({ at, offset = 0, countIn = false } = {}) {
    if (zero !== undefined) stop()
    if (!Number.isFinite(offset) || offset < 0 || offset >= piece.duration) {
      throw new RangeError('Start offset is outside the track')
    }
    const from = countIn && !offset ? -180 / piece.timing.stocking.bpm : offset
    const render = renderer(piece, from)
    let block = render(.8)
    zero = (at ?? context.currentTime + .08) - from
    function schedule() {
      const when = zero + block.time
      const skip = Math.max(0, context.currentTime - when)
      for (const [name, [left, right]] of Object.entries(block.layers)) {
        if (skip >= left.length / rate) continue
        const audio = context.createBuffer(2, left.length, rate)
        audio.copyToChannel(left, 0)
        audio.copyToChannel(right, 1)
        const node = context.createBufferSource()
        node.buffer = audio
        node.connect(faders[name])
        active.add(node)
        node.onended = () => active.delete(node)
        node.start(when + skip, skip)
      }
      timer = setTimeout(() => {
        block = render(.8)
        if (block) schedule()
      }, Math.max(0, (when - context.currentTime - .8) * 1000))
    }
    schedule()
    return zero
  }

  return { start, stop, setMix, setGifts, timing: piece.timing, duration: piece.duration, parts: piece.parts }
}
