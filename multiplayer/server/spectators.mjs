// Public TV follows a single audience shift. Construct a separate wire view:
// a wrapped parcel is only its paper, even when someone is carrying it.
const art = gift => gift && (gift.paper || gift.toy)
export function spectatorFrame(room) {
  if (room.audience !== true || !room.run || !room.game) return null
  const { beat, phase, score, elves, gifts, order, bay } = room.game
  return {
    type: 'spectator', length: room.run.length === 'full' ? 'full' : 'short',
    phase: beat < 0 ? 'ready' : phase, beat, bells: score + (room.run.banked ?? 0),
    elves: elves.map(({ x, y, facing, held }) => ({ x, y, facing, held: art(held) })),
    gifts: gifts.map(gift => ({ x: gift.x, y: gift.y, art: art(gift) })),
    sleigh: phase === 'shipping' && order ? { x: bay?.x ?? 2, y: bay?.y ?? 0 } : null,
  }
}

const waiting = { type: 'spectator', phase: 'waiting' }

// One projector per gateway. Hang off the existing room subscription. Never
// read Redis on behalf of a spectator or synchronously fan out inside a beat.
export function spectators(send) {
  const viewers = new Set()
  let source, lastRun, lastBeat, lastSeen, timer, current = waiting
  const delayed = []

  function flush() {
    const now = Date.now()
    let frame
    while (delayed[0]?.due <= now) frame = delayed.shift().frame
    // A host can vanish without publishing a final beat. Leave enough time
    // for the count-in and tempo change before switching to another shift.
    if (now - lastSeen > 8000) {
      source = null
      frame = waiting
    }
    if (!frame || frame === current) return
    current = frame
    for (const ws of viewers) if (ws.inLodge) send(ws, frame)
  }

  function watch(ws, active) {
    if (active && ws.inLodge) {
      if (viewers.has(ws)) return
      viewers.add(ws)
      if (!timer) {
        timer = setInterval(flush, 125)
        timer.unref?.()
      }
      send(ws, current)
    } else if (viewers.delete(ws) && !viewers.size) {
      clearInterval(timer)
      timer = source = null
      current = waiting
      delayed.length = 0
    }
  }

  function observe(room, update) {
    if (!viewers.size || room.audience !== true || !room.run || !room.game) return
    if (source && room.id !== source) return
    const now = Date.now()
    if (update.closed) {
      if (!source) return
      source = null
      delayed.push({ due: now + 1000, frame: waiting })
      return
    }
    if (source && room.run.id === lastRun && room.game.beat <= lastBeat) return
    source = room.id
    lastRun = room.run.id
    lastBeat = room.game.beat
    lastSeen = now
    delayed.push({ due: now + 1000, frame: spectatorFrame(room) })
  }

  return { watch, observe }
}
