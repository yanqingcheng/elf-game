import { admit, code, command, newRoom, Refusal } from './room.mjs'
import { timing } from '../time.mjs'

const duration = timing.shipping.end + 2400
export function shift(ids, capacity, now, length = 'short') {
  const room = newRoom(code(), now, capacity)
  const tickets = {}
  for (const id of ids) {
    tickets[id] = admit(room, now, id)
    command(room, now, id, { type:'ready', full:length === 'full' })
  }
  command(room, now, ids[0], { type:'start', length, tutorial:length === 'short' })
  room.audience = true
  return {room, update:{tickets}}
}

export function lodge(store, capacity, send) {
  const visitors = new Map()
  let timer, running = false, refreshAt = 0
  function refresh() { refreshAt = 0 }

  function enter(ws, result) {
    refresh()
    ws.room = null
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
    await store.line(ws.connectionId, m.type)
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
      const {queue, poses, ends, active, limit, now, first} = await store.crowd(batch)
      if (queue.length > 1 && ends.length < limit) refresh()
      const elves = poses.map(([id,pose]) => ({id:id.slice(0,10),...pose}))
      const openings = ends.map(at => Math.max(0,at-now))
      while (openings.length < limit) openings.push(Math.max(0, first+3500-now))
      openings.sort((a,b)=>a-b)
      for (const [id,ws] of visitors) {
        const position = queue.indexOf(id)+1
        const wave = Math.floor(Math.max(0,position-1)/capacity)
        const waitMs = openings[wave%limit] + Math.floor(wave/limit)*duration
        send(ws, {type:'lodge', self:id.slice(0,10), elves, position, total:queue.length,
          online:elves.length+active, active, waitMs, result:ws.result})
      }
      if (ends.length < limit && queue.length >= 2 && (queue.length >= capacity || now-first >= 3500)) {
        await store.match(queue.slice(0,capacity),capacity)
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
