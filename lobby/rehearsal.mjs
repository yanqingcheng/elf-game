// One seat can go to a queued presenter. All unclaimed seats go to the line.
export function admit(line, capacity, demoTeam = []) {
  const first = line.find(elf => demoTeam.includes(elf))
  const order = first ? [first, ...line.filter(elf => elf !== first)] : line
  return order.slice(0, capacity)
}

function createTurns(capacity, demoTeam) {
  const away = new Set()
  const onShift = new Map()
  const results = new Map()
  const rooms = []
  let line = [], round = 0

  function act(elf, action) {
    if (action === 'disconnect') {
      away.add(elf)
      onShift.delete(elf)
      results.delete(elf)
    }
    if (action === 'reconnect') away.delete(elf)
    if (action === 'leave' || action === 'disconnect') line = line.filter(id => id !== elf)
    if (action === 'join' && !away.has(elf) && !onShift.has(elf) && !line.includes(elf)) {
      results.delete(elf)
      line.push(elf)
    }
  }

  function start(room, endsAt, bells) {
    const last = rooms[room]
    for (const elf of last?.roster ?? []) {
      // A disconnected elf may have rejoined for a different shift.
      if (onShift.get(elf) !== last) continue
      results.set(elf, { round: last.round, bells })
      onShift.delete(elf)
    }
    const roster = Object.freeze(admit(line, capacity, demoTeam))
    const shift = Object.freeze({ room, round: ++round, roster, endsAt })
    rooms[room] = shift
    for (const elf of roster) onShift.set(elf, shift)
    line = line.filter(elf => !onShift.has(elf))
  }

  function view(elf) {
    const queue = admit(line, line.length, demoTeam)
    const position = queue.indexOf(elf) + 1
    const result = results.get(elf) ?? null
    const state = away.has(elf) ? 'disconnected' : onShift.has(elf) ? 'admitted'
      : position ? 'queued' : result ? 'returned' : 'idle'
    return { ...onShift.get(elf), state, capacity, rooms: rooms.slice(), queue, position, result }
  }
  return { act, start, view }
}

const names = [
  'Pip', 'Berry', 'Fig', 'Coco', 'Ash', 'Robin', 'Eve', 'Maple',
  'Jazz', 'Bean', 'Kit', 'Mint', 'Poppy', 'Ivy', 'Star', 'Tinsel',
  'Hazel', 'Dot', 'Cedar', 'Wren', 'Frost', 'Pudding', 'Clove', 'Moss',
  'Fern', 'Biscuit', 'Pine', 'Ginger', 'Snowdrop', 'Cinnamon', 'Nutmeg', 'Sprout',
]

// Local clock and pretend visitors only. In the full rehearsal, rooms start
// eight seconds apart so you can see one turn over while the others keep going.
export function createRehearsal({ demo = false, crowd = false, full = crowd } = {}) {
  const [count, capacity, interval] = full ? [3, 8, 8000] : [1, 2, 12000]
  const visitors = crowd ? Array.from({ length: 99 }, (_, i) => 'Elf ' + (i + 1)) :
    names.slice(0, (count + 1) * capacity)
  const waiting = crowd ? 75 : capacity - 1
  const presenters = demo ? ['You'] : []
  const turns = createTurns(capacity, presenters)
  let nextStart = interval, nextRoom = 0, filled = false

  function invite(limit) {
    const { rooms, queue } = turns.view('You')
    const busy = new Set([...queue, ...rooms.flatMap(shift => shift.roster)])
    let needed = limit - queue.filter(elf => elf !== 'You').length
    for (const elf of visitors) {
      if (needed <= 0) break
      if (busy.has(elf)) continue
      turns.act(elf, 'join')
      needed--
    }
  }

  for (let i = 0; i < count; i++) {
    invite(capacity)
    turns.start(i, (i + 1) * interval, 0)
  }
  invite(waiting)

  function advance(now) {
    while (true) {
      if (!filled && now >= nextStart - interval / 2) {
        invite(capacity)
        filled = true
      }
      if (now < nextStart) return
      const bells = 1 + (nextStart / interval) % 3
      turns.start(nextRoom, nextStart + count * interval, bells)
      nextRoom = (nextRoom + 1) % count
      nextStart += interval
      invite(waiting)
      filled = false
    }
  }

  function view(now) {
    advance(now)
    const me = turns.view('You')
    const wait = Math.floor((me.position - 1) / capacity)
    const turnAt = me.position ? nextStart + wait * interval : null
    const active = new Set(me.rooms.flatMap(shift => shift.roster))
    const guests = visitors.filter(elf => !active.has(elf))
    return { ...me.rooms[nextRoom], ...me, guests, nextStart, turnAt, demo, full, crowd }
  }

  function act(action, now) {
    advance(now)
    if (action === 'demo') {
      demo = !demo
      if (demo) presenters.push('You')
      else presenters.pop()
    } else {
      turns.act('You', action)
    }
    return view(now)
  }
  return { view, act }
}
