import { randomBytes, randomInt, createHash } from 'node:crypto'
import { createGame, maxSeats, playerView, step } from '../../shared/coop.mjs'
import { actions, grace, levelDuration, returnDelay, schedule, windowMs } from '../time.mjs'

export const code = () => randomBytes(18).toString('base64url')
const digest = token => createHash('sha256').update(token).digest('hex')
const reconnectMs = 8000
const live = room => room.run && room.game.phase !== 'finished'
const endsAt = run => run.zero + schedule(run.length).timing.shipping.end
const continuing = room => room.run?.next === 'full'
export class Refusal extends Error {}
function requireThat(ok, message) {
  if (!ok) throw new Refusal(message)
}

export function newRoom(id, now, capacity = maxSeats) {
  return { id, capacity, seq: 0, expires: now + 900000, seats: [], run: null, pending: [], replay: [] }
}

export function admit(room, now, connection, token) {
  requireThat(room && now < room.expires, 'Room unavailable. Try the invite again or create a new room.')
  if (token) {
    const seat = room.seats.find(s => s.key === digest(token))
    requireThat(seat && seat.until > now, seat?.connection ? 'This elf is already playing.' : 'Your seat expired.')
    Object.assign(seat, { connection, until: null, ready: false })
    return { seat: seat.id, token }
  }
  requireThat(!room.audience, 'Join the queue in the lodge.')
  requireThat(!live(room) && !continuing(room), 'The round has started. Try again after the song.')
  requireThat(room.seats.length < room.capacity, 'Room full. Start another room or play solo.')
  const id = Array.from({ length: room.capacity }, (_, i) => i).find(i => !room.seats.some(s => s.id === i))
  token = code()
  room.seats.push({ id, connection, key: digest(token), ready: false, until: null })
  return { seat: id, token }
}

export function command(room, now, connection, m) {
  const seat = room?.seats.find(s => s.connection === connection)
  requireThat(seat && room.expires > now, 'Seat no longer connected.')
  if (m.type === 'disconnect' || m.type === 'leave') {
    seat.connection = null
    seat.ready = false
    seat.until = now + (m.type === 'leave' ? 0 : reconnectMs)
    return advance(room, now)
  }
  if (m.type === 'ready') {
    seat.ready = true
    seat.full = m.full === true
    return {}
  }
  if (m.type === 'start') {
    requireThat(!room.audience && seat === room.seats[0], 'Only the host can start.')
    requireThat(!live(room) && !continuing(room) && (!room.run || now >= endsAt(room.run)), 'Already playing.')
    requireThat(room.seats.length >= 2 && room.seats.every(s => s.connection && s.ready), 'Waiting for the other elves.')
    const both = room.seats.every(s => s.full)
    requireThat(!m.full || both, 'Everyone must refresh for Level 2.')
    const roster = room.seats.map(s => s.id)
    const zero = now + schedule('short').leadIn
    room.game = createGame(both || m.tutorial ? 1 : randomInt(0x100000000), roster)
    room.run = { id: code(), version: room.game.version, zero, roster, length:'short' }
    if (both) room.run.next = 'full'
    // A host can start a long shift near the end of an invite's lifetime.
    room.run.end = endsAt(room.run) + (both ? levelDuration('full') : 0)
    room.expires = Math.max(room.expires, room.run.end + reconnectMs)
    room.replay = []
    room.pending = []
    return {}
  }
  requireThat(m.type === 'tap' && live(room) && room.run.id === m.run, 'stale')
  const { beat, action, error } = m
  const { beats, timing, length } = schedule(room.run.length)
  requireThat(actions.includes(action) && Number.isInteger(beat) && beat >= 0 && beat < beats.length, 'invalid')
  const dt = now - room.run.zero - beats[beat]
  requireThat(beat > room.game.beat && dt <= grace, 'late')
  requireThat(dt >= -windowMs(beat,length) - 15, 'early')
  requireThat(Number.isFinite(error) && Math.abs(error) <= windowMs(beat,length) &&
    (beat !== 0 && beat !== timing.stocking.offsets.length || error >= 0), 'miss')
  requireThat(!room.pending.some(i => i.seat === seat.id && i.beat === beat), 'duplicate')
  const intent = { seat: seat.id, beat, action, error }
  return advance(room, now, intent)
}

export function nextWake(room) {
  const next = live(room) ? room.run.zero + schedule(room.run.length).beats[room.game.beat + 1] + grace : Infinity
  const returning = continuing(room) ? endsAt(room.run) :
    room.audience && !live(room) ? endsAt(room.run) + returnDelay : Infinity
  return Math.min(next, returning, room.expires, ...room.seats.map(s => s.until ?? Infinity))
}

// All deadline owners use the same snapshot. The store commits only against
// the revision they read, so a racing tap forces a fresh decision.
export function advance(room, now, intent) {
  const update = intent ? { intent } : {}
  room.seats = room.seats.filter(s => s.until === null || s.until > now)
  if (!room.seats.length || now >= room.expires) return { closed: true }
  if (room.audience && !live(room) && !continuing(room) && now >= endsAt(room.run) + returnDelay) {
    return { closed:true, result:{ round:room.run.id, bells:room.game.score + (room.run.banked ?? 0), length:room.run.length ?? 'short' } }
  }
  const { beats } = schedule(room.run?.length)
  while (live(room)) {
    const beat = room.game.beat + 1
    // A tap can beat a delayed timer. Close overdue beats in order before
    // adding it to its own beat, including at the exact grace deadline.
    if (intent?.beat === beat) room.pending.push(intent)
    const deadline = room.run.zero + beats[beat] + grace
    if (now < deadline && !room.seats.every(s => room.pending.some(i => i.seat === s.id))) break
    const intents = room.pending
    for (const elf of room.game.elves) {
      if (!room.seats.some(s => s.id === elf.seat)) {
        const index = intents.findIndex(i => i.seat === elf.seat)
        if (index !== -1) intents.splice(index, 1)
        intents.push({ beat, seat: elf.seat, action: 'depart' })
      }
    }
    const result = step(room.game, beat, intents)
    room.game = result.state
    room.replay.push(...intents)
    room.pending = []
    update.events ??= []
    update.events.push(...result.events)
    if (!live(room) && !continuing(room)) for (const s of room.seats) s.ready = false
  }
  // Keep the crew and seat tokens, but never let a queued action, old
  // packet, or wrapped gift from the tutorial reach the second board.
  if (continuing(room) && now >= endsAt(room.run)) {
    const { roster, end } = room.run
    const banked = room.game.score
    const zero = endsAt(room.run) + schedule('full').leadIn
    room.game = createGame(randomInt(0x100000000), roster, 'full')
    room.run = { id:code(), version:room.game.version, length:'full', zero, end, roster, banked }
    room.replay = []
    room.pending = []
    return {}
  }
  return update
}

// Only the socket's own view crosses the wire. The seed, seat credentials,
// hidden parcels and other elves' orders stay with the authority.
export function snapshot(room, seat, events = []) {
  return {
    type: 'state', seq: room.seq, capacity: room.capacity, run: room.run,
    seats: room.seats.map(s => ({ id: s.id, online: !!s.connection, ready: s.ready, full: !!s.full })),
    view: room.game ? playerView(room.game, seat) : null,
    pending: room.pending, events,
  }
}
