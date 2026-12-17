// One seat can go to a queued presenter. All unclaimed seats go to the line.
export function admit(line, capacity, demoTeam = []) {
  const first = line.find(elf => demoTeam.includes(elf))
  const order = first ? [first, ...line.filter(elf => elf !== first)] : line
  return order.slice(0, capacity)
}

export function createTurns(capacity, demoTeam = []) {
  const away = new Set()
  const onShift = new Set()
  const results = new Map()
  let line = [], roster = [], round = 0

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

  function start(bells) {
    for (const elf of onShift) results.set(elf, { round, bells })
    onShift.clear()
    round++
    roster = Object.freeze(admit(line, capacity, demoTeam))
    for (const elf of roster) onShift.add(elf)
    line = line.filter(elf => !onShift.has(elf))
  }

  function view(elf) {
    const queue = admit(line, line.length, demoTeam)
    const position = queue.indexOf(elf) + 1
    const result = results.get(elf) ?? null
    const state = away.has(elf) ? 'disconnected' : onShift.has(elf) ? 'admitted'
      : position ? 'queued' : result ? 'returned' : 'idle'
    return { state, round, capacity, roster, queue, position, result }
  }
  return { act, start, view }
}

export const visitors = ['Pip', 'Berry', 'Fig', 'Coco']
export const shiftMs = 12000

// No server or game clock. Visitors fill one seat early and another halfway
// through each shift, using the same line as the player.
export function createRehearsal({ demo = false } = {}) {
  const turns = createTurns(2, demo ? ['You'] : [])
  let nextStart = shiftMs, secondInLine = false
  function invite(count) {
    const { roster, queue } = turns.view('You')
    if (queue.filter(elf => elf !== 'You').length >= count) return
    const next = visitors.find(elf => !roster.includes(elf) && !queue.includes(elf))
    if (next) turns.act(next, 'join')
  }
  invite(1)
  invite(2)
  turns.start(0)
  invite(1)

  function advance(now) {
    while (true) {
      if (!secondInLine && now >= nextStart - shiftMs / 2) {
        invite(2)
        secondInLine = true
      }
      if (now < nextStart) return
      const bells = 1 + (nextStart / shiftMs) % 3
      turns.start(bells)
      nextStart += shiftMs
      invite(1)
      secondInLine = false
    }
  }

  function view(now) {
    advance(now)
    const me = turns.view('You')
    const wait = Math.floor((me.position - 1) / me.capacity)
    const turnAt = me.position ? nextStart + wait * shiftMs : null
    return { ...me, nextStart, turnAt, demo }
  }

  function act(action, now) {
    advance(now)
    turns.act('You', action)
    return view(now)
  }
  return { view, act }
}
