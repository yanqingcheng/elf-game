import * as warehouse from '../shared/warehouse.mjs'
const { at, directions } = warehouse

export const paperName = { red: 'red stripes', blue: 'blue dots', green:'green trees', gold:'gold stars' }
export const describe = gift => gift.paper ? paperName[gift.paper] + ' parcel' : gift.toy

// Every hint uses the same public view as the board. A wrapped parcel must
// always offer Load, even when the hidden toy would make the sleigh refuse it.
export function controls(view, layout = warehouse) {
  const { BOARD, obstruction, canLand } = layout
  const { elf: { held }, target, gifts, sleigh, throwZone } = view
  const tile = obstruction(view, target)
  const mark = at(target)
  const here = sleigh && mark(sleigh.bay ?? BOARD.bay)
  const ahead = ({
    factory: 'conveyor', bay: here ? 'sleigh' : 'empty arch', wall: 'wall',
    station: paperName[BOARD.stations.find(mark)?.paper] + ' roll',
  })[tile] ?? (tile === 'gift' ? describe(gifts.find(mark)) : 'floor')
  const hint = (use, reason) => ({ use, reason, ahead, available: !reason, canThrow: throwZone.length > 0 })

  if (tile === 'wall') return hint('Wall', BOARD.walls?.some(mark) ? 'Blocked aisle' : 'Edge of the workshop')
  if (tile === 'factory') return hint('Belt', 'Toys come out above the belt')
  if (tile === 'gift') return held ? hint('Full', 'Set down your gift first') : hint('Take')
  if (tile === 'bay' && !here) return hint('Empty', sleigh ? 'Try the other arch' :
    view.score && !view.incomingSleigh ? 'Last sleigh away!' : 'No sleigh here yet')
  if (!held) return hint('Take', 'Face a toy or parcel first')
  if (tile === 'station') return held.paper ? hint('Wrapped', 'Unwrap first') : hint('Wrap')
  if (tile === 'bay') return held.paper ? hint('Load') : hint('Bare toy', 'Wrap your toy first')
  return canLand(view, target) ? hint('Place') : hint('No room', 'Keep a path clear')
}

const messages = {
  pickup: 'Got it!', wrap: 'Wrapped!', unwrap: 'Unwrapped!', place: 'Set down',
  throw: 'On its way!', deliver: 'Shipped! +1 bell', move: 'On beat!',
}

export function response(view, action, events, layout) {
  const event = events.find(e => !['phase', 'supply', 'arrive'].includes(e.type))
  if (!event) return
  const { type, reason } = event
  if (type === 'blocked' && Object.hasOwn(directions, action) && ['station', 'gift', 'bay'].includes(reason)) {
    return { type: 'turn', text: 'Facing ' + controls(view, layout).ahead }
  }
  if (type === 'reject' || type === 'blocked') {
    const text = action === 'throw' ? (view.elf.held ? 'No safe landing' : 'Take a gift first')
      : action === 'unwrap' ? 'No paper to remove'
      : controls(view, layout).reason ?? 'Wrong parcel! Try again'
    return { type, text }
  }
  return { type, text: messages[type] }
}

export function mission(view, layout = warehouse, phase = view.phase) {
  const { BOARD } = layout
  if (phase === 'warning' || phase === 'countIn') return 'Three knocks, then a faster beat'
  if (view.incomingSleigh) return 'Another sleigh is coming!'
  if (view.sleigh?.bay) return 'Read the order at the ' + (at(BOARD.bay)(view.sleigh.bay) ? 'left' : 'right') + ' arch'
  if (view.sleigh) return 'Stand by the sleigh to see its order'
  if (view.score) return !BOARD.bays && view.score === 3 ? 'All three sleighs loaded!' : 'Last sleigh away!'
  const { held } = view.elf
  if (at(view.target)(BOARD.factory)) return 'New toys come off the belt'
  if ((BOARD.bays ?? [BOARD.bay]).some(at(view.target))) return 'Wait here or stock another toy'
  if (held?.paper) return BOARD.bays ? 'Stock gifts near the two arches' : 'Carry the gift to the top arch'
  if (held) {
    if (BOARD.stations.some(at(view.target))) return 'Guess the paper or wait for the order'
    const { x, y } = view.elf
    if (BOARD === warehouse.BOARD && x === BOARD.bay.x) {
      const row = BOARD.stations[0].y
      if (y === row) return 'Turn left or right to face a roll'
      if (y > row && !view.gifts.some(g => g.x === x && g.y >= row && g.y < y)) {
        return 'Go up between the paper rolls'
      }
    }
    return 'Face a paper roll to wrap'
  }
  return controls(view, layout).available ? 'Tap Take on a gold pulse' : 'Face a toy with the arrows'
}
