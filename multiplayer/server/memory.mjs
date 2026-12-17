// Single-process practice rooms. Used locally and on the invite-only demo.
import { Refusal } from './room.mjs'

export function memoryStore(limit) {
  const rooms = new Map()
  let publish
  // The last socket takes its wake-up timer with it. Honour reconnects until
  // the last seat expires, then make the room available on the next request.
  function prune(now) {
    for (const [id, room] of rooms) {
      if (room.expires <= now || room.seats.every(s => s.until !== null && s.until <= now)) {
        rooms.delete(id)
      }
    }
  }
  return {
    mode: 'practice',
    subscribe(fn) { publish = fn },
    async read(id) {
      prune(Date.now())
      return rooms.get(id)
    },
    async change(id, apply, create = false) {
      const now = Date.now()
      prune(now)
      if (create && rooms.size >= limit) throw new Refusal('All rooms busy. Try again shortly or play solo.')
      const before = rooms.get(id)
      if (!create && !before) throw new Refusal('Room unavailable. Try the invite again or start a new room.')
      const { room, update, result } = apply(structuredClone(before), now)
      room.seq++
      if (update.closed) rooms.delete(id)
      else rooms.set(id, room)
      publish(room, update)
      return { room, result }
    },
  }
}
