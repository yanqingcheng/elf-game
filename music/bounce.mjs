import { mkdirSync, writeFileSync } from 'node:fs'
import { rate } from './kit.mjs'
import { score } from './score.mjs'
import { renderer } from './render.mjs'

const length = process.argv[2] ?? 'short'
const dir = new URL('./out/' + length + '/', import.meta.url)
const piece = score(length)
const { timing, duration } = piece
mkdirSync(dir, { recursive: true })
writeFileSync(new URL('beats.json', dir), JSON.stringify(timing, null, 2) + '\n')

function wav(name, [left, right]) {
  const data = Buffer.alloc(44 + left.length * 4)
  data.write('RIFF', 0)
  data.writeUInt32LE(data.length - 8, 4)
  data.write('WAVEfmt ', 8)
  data.writeUInt32LE(16, 16)
  data.writeUInt16LE(1, 20)
  data.writeUInt16LE(2, 22)
  data.writeUInt32LE(rate, 24)
  data.writeUInt32LE(rate * 4, 28)
  data.writeUInt16LE(4, 32)
  data.writeUInt16LE(16, 34)
  data.write('data', 36)
  data.writeUInt32LE(data.length - 44, 40)
  let peak = 0, power = 0
  for (let i = 0; i < left.length; i++) {
    const l = left[i], r = right[i]
    peak = Math.max(peak, Math.abs(l), Math.abs(r))
    if (!(peak < 1)) throw Error(name + ' invalid sample at ' + i / rate + ' s: ' + peak)
    power += l * l + r * r
    data.writeInt16LE(Math.round(l * 32767), 44 + 4 * i)
    data.writeInt16LE(Math.round(r * 32767), 46 + 4 * i)
  }
  const db = v => (20 * Math.log10(v)).toFixed(1)
  console.log(name, 'peak', db(peak), 'RMS', db(Math.sqrt(power / (2 * left.length))))
  writeFileSync(new URL(name + '.wav', dir), data)
}

const { layers } = renderer(piece)(duration)
const mix = [new Float32Array(duration * rate), new Float32Array(duration * rate)]
for (const [name, stereo] of Object.entries(layers)) {
  wav(name, stereo)
  for (let ch = 0; ch < 2; ch++) {
    for (let i = 0; i < mix[ch].length; i++) mix[ch][i] += stereo[ch][i]
  }
}
wav('mix', mix)
