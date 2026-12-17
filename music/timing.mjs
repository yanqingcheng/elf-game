// All offsets are from the first *playable* stocking downbeat. No encoder delay.
export function roundTiming(length = 'short', { stocking = 120, shipping = 150 } = {}) {
  if (length !== 'short' && length !== 'full') throw new RangeError('Choose short or full')
  const phase = (bpm, beats, start) => {
    if (!Number.isFinite(bpm) || bpm <= 0 || bpm > 160) throw new RangeError('Expected 0 < bpm ≤ 160')
    const ms = 60000 / bpm
    return {
      bpm, start, end: start + beats * ms,
      offsets: Array.from({ length: beats }, (_, i) => start + i * ms),
    }
  }
  const stock = phase(stocking, length === 'short' ? 16 : 96, 0)
  const count = phase(shipping, 3, stock.end + 2000)
  return {
    stocking: stock, warning: stock.end, countIn: count.offsets,
    shipping: phase(shipping, length === 'short' ? 32 : 224, count.end),
  }
}
