export const side = 3000
export const landmarks = {
  tree: [586, 820], presents: [365, 965], door: [1500, 590], shop: [2430, 940],
}
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

export function floorPoint(x, y) {
  x = clamp(x, 294, 2706)
  const edge = Math.abs(x - 1500) > 910
  return { x, y: clamp(y, edge ? 936 : 530, edge ? 2340 : 2540) }
}

export function normalise({ x, y }) {
  return [Math.round((x - 294) / 2412 * 1000) / 1000, Math.round((y - 530) / 2010 * 1000) / 1000]
}

export function position(x, y) {
  return floorPoint(294 + 2412 * x, 530 + 2010 * y)
}

export function spawn(i) {
  // Spread arrivals over a staggered grid with space at the centre for you.
  const column = i % 10, row = Math.floor(i / 10) % 10
  return floorPoint(390 + column * 243 + 55 * Math.sin(i * 17),
    665 + row * 194 + 52 * Math.cos(i * 9))
}
