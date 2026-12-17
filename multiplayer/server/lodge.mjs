import { admit, code, command, newRoom, Refusal } from './room.mjs'
import { roundDuration } from '../time.mjs'

export function shift(ids, capacity, now, both = false, id = code()) {
  const room = newRoom(id, now, capacity)
  const tickets = {}
  for (const id of ids) {
    tickets[id] = admit(room, now, id)
    command(room, now, id, { type:'ready', full:both })
  }
  command(room, now, ids[0], { type:'start', tutorial:true })
  room.audience = true
  return {room, update:{tickets}}
}

export function lodge(store, capacity, send) {
  const visitors = new Map()
  let timer, running = false, refreshAt = 0
  function refresh() { refreshAt = 0 }

  function enter(ws, result, full = ws.full) {
    refresh()
    ws.room = null
    ws.pose = null
    ws.full = full || result?.length === 'full'
    ws.inLodge = true
    ws.result = result
    visitors.set(ws.connectionId, ws)
    if (!timer) {
      timer = setInterval(tick, 400)
      timer.unref()
    }
    send(ws,{ type:'entered' })
  }

  function remove(ws) {
    refresh()
    ws.inLodge = false
    visitors.delete(ws.connectionId)
    if (!visitors.size) {
      clearInterval(timer)
      timer = null
    }
  }

  async function receive(ws, m) {
    if (m.type === 'walk') {
      if ([m.x,m.y].every(v => Number.isFinite(v) && v >= 0 && v <= 1) && [0,1,2].includes(m.look)) {
        refresh()
        ws.pose = { x:m.x, y:m.y, look:m.look }
      }
      return
    }
    if (m.type !== 'queue' && m.type !== 'unqueue') throw new Refusal('Join a shift first.')
    if (m.type === 'queue') ws.full = m.full === true
    await store.line(ws.connectionId, m.type, ws.full)
    refresh()
  }

  function assign(room, tickets, attach) {
    for (const [id,ticket] of Object.entries(tickets)) {
      const ws = visitors.get(id)
      if (!ws) continue
      remove(ws)
      attach(ws,room,ticket)
    }
  }

  async function tick() {
    if (running || !visitors.size || Date.now() < refreshAt) return
    refreshAt = Date.now() + 2000
    running = true
    try {
      const batch = [...visitors].map(([id,ws]) => [id, ws.pose ?? {}])
      const {lines, poses, ends, active, limit, now} = await store.crowd(batch)
      const elves = poses.map(([id,pose]) => ({id:id.slice(0,10),...pose}))
      const openings = ends.map(at => Math.max(0,at-now))
      while (openings.length < limit) openings.push(0)
      openings.sort((a,b)=>a-b)
      const positions = new Map()
      for (const line of lines) {
        line.queue.forEach((id,i) => positions.set(id,{line,position:i+1}))
      }
      for (const [id,ws] of visitors) {
        const {line,position} = positions.get(id) ?? {line:lines[ws.full ? 0 : 1],position:0}
        const {queue,first,both} = line
        const wave = Math.floor(Math.max(0,position-1)/capacity)
        const waitMs = Math.max(queue.length < capacity ? first+3500-now : 0,
          openings[wave%limit] + Math.floor(wave/limit)*roundDuration(both))
        send(ws, {type:'lodge', self:id.slice(0,10), elves, position, total:queue.length,
          online:elves.length+active, active, waitMs, result:ws.result})
      }
      if (ends.length < limit) {
        const ready = lines.filter(line => line.queue.length >= 2).sort((a,b) => a.first-b.first)
        if (ready.length) refresh()
        const next = ready.find(({queue,first}) => queue.length >= capacity || now-first >= 3500)
        if (next) await store.match(next.queue.slice(0,capacity),capacity,next.both)
      }
    } catch (e) {
      if (e instanceof Refusal) return
      console.error('lodge', e.code || e.name)
      for (const ws of visitors.values()) ws.close(1012,'Lobby unavailable')
    } finally { running = false }
  }

  function close(ws) {
    if (!ws.inLodge) return
    remove(ws)
    store.line(ws.connectionId,'exit').catch(() => {})
  }
  return { enter, receive, assign, close, refresh }
}
