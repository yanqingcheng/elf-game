import { createServer } from 'node:http'
import { WebSocketServer, WebSocket } from 'ws'
import { maxSeats } from '../../shared/coop.mjs'
import { admit, advance, code, command, newRoom, nextWake, Refusal, snapshot } from './room.mjs'
import { memoryStore } from './memory.mjs'

function send(ws, message) {
  if (ws.readyState !== WebSocket.OPEN) return
  if (ws.bufferedAmount > 131072) return ws.close(1013, 'Slow connection')
  ws.send(JSON.stringify(message))
}

export function createService({
  server = createServer((req, res) => res.writeHead(426).end('WebSocket required')),
  capacity = maxSeats, store = memoryStore(3), origins = [],
} = {}) {
  const wss = new WebSocketServer({ server, path: '/api/ws', maxPayload: 1536 })
  const groups = new Map()

  function schedule(group, room) {
    clearTimeout(group.timer)
    if (!group.sockets.size) return
    group.timer = setTimeout(() => {
      store.change(room.id, (current, now) => ({ room: current, update: advance(current, now) }))
        .catch(() => { for (const ws of group.sockets) ws.close(1012, 'Room unavailable') })
    }, Math.max(1, nextWake(room) - Date.now()))
  }

  store.subscribe((room, update) => {
    const group = groups.get(room.id)
    if (!group || group.seq >= room.seq) return
    group.seq = room.seq
    for (const ws of group.sockets) {
      if (update.closed || !room.seats.some(s => s.connection === ws.connectionId)) {
        ws.close(1000, 'Seat released')
        continue
      }
      if (update.intent) send(ws, { type:'intent', run:room.run.id, ...update.intent })
      if (!update.intent || update.events) send(ws, snapshot(room, ws.seat, update.events))
    }
    if (!update.closed) schedule(group, room)
  })

  function act(ws, message) {
    return store.change(ws.room, (room, now) => ({
      room, update: command(room, now, ws.connectionId, message),
    }))
  }

  function detach(ws) {
    const group = groups.get(ws.room)
    if (!group?.sockets.delete(ws)) return
    if (!group.sockets.size) {
      clearTimeout(group.timer)
      groups.delete(ws.room)
    }
    act(ws, { type:'disconnect' }).catch(() => {})
  }

  async function enter(ws, message) {
    const create = message.type === 'create'
    const id = create ? code() : message.room
    if (typeof id !== 'string' || !/^[\w-]{24}$/.test(id) ||
        (message.token != null && typeof message.token !== 'string')) throw new Refusal('Invalid invite.')
    const { room, result } = await store.change(id, (old, now) => {
      const room = create ? newRoom(id, now, capacity) : old
      const result = admit(room, now, ws.connectionId, create ? null : message.token)
      return { room, update: {}, result }
    }, create)
    ws.room = id
    ws.seat = result.seat
    if (!groups.has(id)) groups.set(id, { sockets: new Set(), seq: -1 })
    const group = groups.get(id)
    group.sockets.add(ws)
    if (ws.readyState !== WebSocket.OPEN) return detach(ws)
    send(ws, { type:'welcome', room:id, ...result, mode:store.mode, region:process.env.VERCEL_REGION ?? 'local' })
    send(ws, snapshot(room, ws.seat))
    schedule(group, room)
  }

  async function receive(ws, m) {
    if (!m || typeof m.type !== 'string') throw new Refusal('Bad message.')
    if (m.type === 'ping' && Number.isFinite(m.echo)) {
      return send(ws, { type:'pong', echo:m.echo, now:Date.now() })
    }
    if (!ws.room) {
      if (!['create','join'].includes(m.type)) throw new Refusal('Join first.')
      return enter(ws, m)
    }
    if (m.type === 'sync') {
      const room = await store.read(ws.room)
      if (!room?.seats.some(s => s.connection === ws.connectionId)) throw new Refusal('Room expired.')
      return send(ws, snapshot(room, ws.seat))
    }
    if (!['ready','tap','start','leave'].includes(m.type)) throw new Refusal('Bad message.')
    await act(ws, m)
  }

  wss.on('connection', (ws, req) => {
    const origin = req.headers.origin
    if (!origins.includes(origin) && !(origins.length === 0 && origin === 'http://' + req.headers.host)) {
      return ws.close(1008, 'Game origin required')
    }
    ws.connectionId = code()
    const timeout = setTimeout(() => { if (!ws.room) ws.close(1008, 'Join timed out') }, 15000)
    let windowStart = Date.now(), count = 0, chain = Promise.resolve()
    ws.on('error', () => ws.terminate())
    ws.on('message', (raw, binary) => {
      if (Date.now() - windowStart >= 1000) { windowStart = Date.now(); count = 0 }
      if (binary || ++count > 40) return ws.close(1008, 'Slow down')
      let m
      try { m = JSON.parse(raw.toString()) } catch { return ws.close(1007, 'Bad JSON') }
      chain = chain.then(() => ws.readyState === WebSocket.OPEN && receive(ws, m)).catch(error => {
        if (!(error instanceof Refusal)) console.error('room operation', error.code || error.name)
        const reason = error instanceof Refusal ? error.message : 'Service unavailable. Please retry.'
        send(ws, m?.type === 'tap' ? { type:'reject', beat:m.beat, run:m.run, reason } : { type:'error', reason })
        if (!ws.room || !(error instanceof Refusal)) ws.close(1013)
      })
    })
    ws.on('close', () => {
      clearTimeout(timeout)
      detach(ws)
    })
  })
  server.on('close', () => {
    for (const group of groups.values()) clearTimeout(group.timer)
    store.close?.()
  })
  return server
}
