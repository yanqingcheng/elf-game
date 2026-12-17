import { rate, sample } from './kit.mjs'

// Four delay lines, rotated by a Hadamard matrix. Keep the low end dry and
// darken the returns so the next footfall stays distinct.
function room() {
  const a = new Float32Array(947), b = new Float32Array(1151)
  const c = new Float32Array(1327), d = new Float32Array(1607)
  let i = 0, low = 0, x = 0, y = 0, z = 0, w = 0
  return (left, right, send) => {
    for (let n = 0; n < left.length; n++, i++) {
      const l = left[n], r = right[n]
      const mid = .5 * (l + r)
      low += .056 * (mid - low)
      const input = (mid - low) * send
      x += .57 * (a[i % a.length] - x)
      y += .57 * (b[i % b.length] - y)
      z += .57 * (c[i % c.length] - z)
      w += .57 * (d[i % d.length] - w)
      a[i % a.length] = input + .398 * (x + y + z + w)
      b[i % b.length] = input + .398 * (x - y + z - w)
      c[i % c.length] = input + .398 * (x + y - z - w)
      d[i % d.length] = -input + .398 * (x - y - z + w)
      left[n] = l + x + z - w
      right[n] = r + y - z - w
    }
  }
}

function strike(e, start, left, right) {
  const { pcm, speed, release } = sample(e.voice, e.key, e.gate)
  const offset = Math.round(e.time * rate) - start
  const gate = release ? Math.round(e.gate * rate) : pcm.length
  const fade = release ? release * rate : 1
  const end = Math.min(left.length - offset, gate + fade, (pcm.length - 1) / speed)
  const l = e.volume * Math.sqrt(1 - e.pan)
  const r = e.volume * Math.sqrt(1 + e.pan)
  for (let i = Math.max(0, -offset); i < end; i++) {
    const pos = i * speed
    const j = Math.floor(pos)
    const v = pcm[j] + (pcm[j + 1] - pcm[j]) * (pos - j)
    const env = i < gate ? 1 : (1 - (i - gate) / fade) ** 2
    left[i + offset] += v * env * l
    right[i + offset] += v * env * r
  }
}

// Produce the stems in lockstep, one block at a time. No browser-side file
// decoding, playbackRate drift or song-length allocation. Durations in seconds.
export function renderer(piece, from = 0) {
  const parts = piece.parts.map(id => ({
    id, reverb: room(), notes: piece.events.filter(e => e.part === id),
  }))
  let cursor = Math.round(from * rate)
  const total = Math.round(piece.duration * rate)
  return function render(seconds) {
    if (cursor >= total) return null
    const size = Math.min(total - cursor, Math.round(seconds * rate))
    const start = cursor
    cursor += size
    const layers = {}
    for (const { id, reverb, notes } of parts) {
      const left = new Float32Array(size), right = new Float32Array(size)
      for (const e of notes) {
        if (e.time > cursor / rate) break
        if (e.time + 3 > start / rate) strike(e, start, left, right)
      }
      reverb(left, right, id === 'backing' ? .068 : .158)
      const gain = .51
      for (let i = 0; i < size; i++) {
        const fade = Math.min(1, (total - start - i) / (rate * .09))
        left[i] *= gain * fade
        right[i] *= gain * fade
      }
      layers[id] = [left, right]
    }
    return { time: start / rate, layers }
  }
}
