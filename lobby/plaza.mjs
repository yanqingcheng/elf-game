export const side = 3000
export const landmarks = {
  tree: [586, 820], presents: [365, 965], door: [1500, 590], shop: [2430, 940], sign: [1830, 1425],
}
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

export function floorPoint(x, y) {
  x = clamp(x, 294, 2706)
  const edge = Math.abs(x - 1500) > 910
  return { x, y: clamp(y, edge ? 936 : 530, edge ? 2340 : 2540) }
}

// Slide along the blocked corners without jumping across the tree or tailor.
export function moveOnFloor(from, dx, dy) {
  const x = from.x + dx, y = from.y + dy
  if (from.y < 936 || from.y > 2340) return floorPoint(clamp(x, 590, 2410), y)
  return floorPoint(x, y)
}

export function normalise({ x, y }) {
  return [Math.round((x - 294) / 2412 * 1000) / 1000, Math.round((y - 530) / 2010 * 1000) / 1000]
}

export function position(x, y) {
  return floorPoint(294 + 2412 * x, 530 + 2010 * y)
}

// Leave clear lanes at the corners and place the first arrivals together.
const distance = p => Math.hypot(p.x - 1500, p.y - 1530)
const places = Array.from({ length: 100 }, (_, i) => {
  const column = i % 10, row = Math.floor(i / 10)
  const edge = column === 0 || column === 9
  return floorPoint(375 + column * 250 + 32 * Math.sin(i * 17),
    (edge ? 975 + row * 146 : 625 + row * 200) + 28 * Math.cos(i * 9))
}).sort((a, b) => distance(a) - distance(b))

export function spawn(i) {
  return places[i % places.length]
}

// A new connection may see other arrivals before their first walk packet.
// Allocate the empty places in the same order for that entire batch.
export function arrivals(people) {
  const occupied = [], waiting = []
  for (const person of people) {
    if (person?.id == null) continue
    if (Number.isFinite(person.x) && Number.isFinite(person.y)) occupied.push(position(person.x, person.y))
    else waiting.push(person.id)
  }
  const result = new Map()
  if (!waiting.length) return result
  const open = places.filter(p => !occupied.some(q => Math.hypot(p.x - q.x, p.y - q.y) < 116))
  waiting.forEach((id, i) => result.set(id, open[i] ?? spawn(i)))
  return result
}
