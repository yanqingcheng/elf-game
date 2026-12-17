export const BOARD = {
  width: 5, height: 6,
  bay: { x: 2, y: 0 },
  stations: [{ x: 1, y: 2, paper: 'red' }, { x: 3, y: 2, paper: 'blue' }],
  factory: { x: 2, y: 5 },
  outlet: { x: 2, y: 4 },
}

export const directions = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] }
export const at = point => item => point.x === item.x && point.y === item.y

export function ahead({ x, y, facing }) {
  const [dx, dy] = directions[facing]
  return { x: x + dx, y: y + dy }
}

export function createWarehouse(BOARD, distance = 3) {
  const { bays = [BOARD.bay], walls = [] } = BOARD
  const inside = ({ x, y }) => x >= 0 && y >= 0 && x < BOARD.width && y < BOARD.height
  const index = ({ x, y }) => y * BOARD.width + x
  const cells = Array.from({ length: BOARD.width * BOARD.height }, (_, i) => ({
    x: i % BOARD.width, y: Math.floor(i / BOARD.width),
  }))
  const neighbours = cells.map(cell => Object.keys(directions)
    .map(facing => ahead({ ...cell, facing })).filter(inside).map(index))

  function obstruction(state, square) {
    if (!inside(square)) return 'wall'
    if (at(square)(BOARD.factory)) return 'factory'
    if (walls.some(at(square))) return 'wall'
    if (bays.some(at(square))) return 'bay'
    if (BOARD.stations.some(at(square))) return 'station'
    if (state.gifts.some(at(square))) return 'gift'
  }

  // Walk the proposed floor from the elf. Count adjacent objects as reachable,
  // but never walk through one. Empty pockets may close off until a box moves.
  function canLand(state, target) {
    const elves = state.elves ?? [state.elf]
    if (!elves.length || elves.some(at(target)) || obstruction(state, target)) return false
    const required = [...bays, ...BOARD.stations, ...state.gifts, target].map(index)
    const solid = new Set([...required, ...walls.map(index), index(BOARD.factory)])
    const queue = [index(elves[0])]
    const reached = new Set(queue)
    for (const square of queue) {
      for (const next of neighbours[square]) {
        if (reached.has(next)) continue
        reached.add(next)
        if (!solid.has(next)) queue.push(next)
      }
    }
    return reached.has(index(BOARD.outlet)) && required.every(i => reached.has(i)) &&
      elves.every(elf => reached.has(index(elf)))
  }

  // Clip the landing circle to safe floor.
  function throwZone(state, elf = state.elf) {
    if (!elf.held) return []
    const { x, y, facing } = elf
    const [dx, dy] = directions[facing]
    return cells.filter(cell =>
      (cell.x - x - distance * dx) ** 2 + (cell.y - y - distance * dy) ** 2 <= 1.5 ** 2 &&
      canLand(state, cell))
  }

  // Walk to an interaction, avoiding even an empty outlet since it can refill
  // mid-trip. Reading a bay needs proximity, other actions need a turn and use.
  function useAt(state, start, target, readOnly = false) {
    if (!start) return null
    const queue = [start]
    const seen = new Set([index(start)])
    for (const stop of queue) {
      for (const facing of Object.keys(directions)) {
        const next = ahead({ ...stop, facing })
        if (at(target)(next)) {
          if (readOnly) return stop
          return { ...stop, facing, beats: stop.beats + (stop.facing === facing ? 1 : 2) }
        }
        if (seen.has(index(next)) || obstruction(state, next) || at(BOARD.outlet)(next)) continue
        seen.add(index(next))
        queue.push({ ...next, facing, beats: stop.beats + 1 })
      }
    }
    return null
  }

  return { BOARD, cells, obstruction, canLand, throwZone, useAt }
}

export const { cells, obstruction, canLand, throwZone, useAt } = createWarehouse(BOARD)
