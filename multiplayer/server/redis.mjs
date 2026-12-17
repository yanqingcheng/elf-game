import Redis from 'ioredis'
import { queueStore, selectCrew } from './queue.mjs'
import { schedule, grace } from '../time.mjs'
import { Refusal } from './room.mjs'

const read = `
local t = redis.call('TIME')
return {redis.call('GET', KEYS[1]), t[1]*1000 + math.floor(t[2]/1000)}`

// The comparison covers the entire previous revision, including the run,
// outstanding inputs and connection IDs. No update is visible before commit.
const commit = `
local previous = redis.call('GET', KEYS[1])
if (previous or '') ~= ARGV[1] then return 0 end
local t = redis.call('TIME')
local now = t[1]*1000 + math.floor(t[2]/1000)
if not previous then
  redis.call('ZREMRANGEBYSCORE', KEYS[2], '-inf', now)
  for _, key in ipairs(redis.call('ZRANGE', KEYS[2], 0, -1)) do
    local data = redis.call('GET', key)
    local active = false
    if data then
      for _, seat in ipairs(cjson.decode(data).seats) do
        if seat['until'] == cjson.null or tonumber(seat['until']) > now then active = true end
      end
    end
    if not active then redis.call('ZREM', KEYS[2], key) end
  end
  if redis.call('ZCARD', KEYS[2]) >= tonumber(ARGV[5]) then return -1 end
end
if ARGV[6] ~= '' and now > tonumber(ARGV[6]) then return -2 end
${selectCrew}
if ARGV[2] == '' then
  redis.call('DEL', KEYS[1])
  redis.call('ZREM', KEYS[2], KEYS[1])
else
  redis.call('SET', KEYS[1], ARGV[2], 'PXAT', ARGV[3])
  redis.call('ZADD', KEYS[2], ARGV[7], KEYS[1])
end
if ARGV[10] ~= '' then
  redis.call('RPUSH',KEYS[8],ARGV[10])
  redis.call('PEXPIRE',KEYS[8],900000)
end
redis.call('PUBLISH', KEYS[3], ARGV[4])
return 1`

export function redisStore(url, limit, namespace = 'shipmas:v1:') {
  const db = new Redis(url, { maxRetriesPerRequest:1, commandTimeout:2500, lazyConnect:true })
  const sub = db.duplicate({ commandTimeout:undefined })
  const stream = namespace + 'updates'
  const key = id => namespace + 'room:' + id
  for (const client of [db,sub]) client.on('error', e => console.error('room store', e.code || e.name))
  const keys = ['visitors','queue','poses','queue:round'].map(k => namespace + k)
  let ready
  function connect() {
    ready ??= sub.subscribe(stream).catch(e => { ready = null; throw e })
    return ready
  }
  const store = {
    mode: 'shared',
    subscribe(fn) {
      sub.on('message', (_,raw) => {
        const {room, update} = JSON.parse(raw)
        fn(room, update)
      })
    },
    async read(id) { return JSON.parse(await db.get(key(id))) },
    async change(id, apply, create = false, ids) {
      await connect()
      for (let attempt = 0; attempt < 24; attempt++) {
        const [before, now] = await db.eval(read, 1, key(id))
        if (!before && !create) throw new Refusal('Room expired. Please start another.')
        const previous = JSON.parse(before)
        const runId = previous?.run?.id
        const {room, update, result} = apply(previous, now)
        room.seq++
        const deadline = update.intent ? room.run.zero + schedule(room.run.length).beats[update.intent.beat] + grace : ''
        // Write each resolved batch once, inside the successful transaction.
        // The live snapshot and gateway broadcasts stay small through beat 319.
        const replay = room.run && room.run.id !== runId
          ? JSON.stringify({ ...room.run, seed:room.game.seed })
          : room.replay.length ? JSON.stringify(room.replay) : ''
        room.replay = []
        const ok = await db.eval(commit, 8, key(id), namespace+'active', stream, ...keys, namespace+'replay:'+(room.run?.id ?? id),
          before ?? '', update.closed ? '' : JSON.stringify(room), room.expires,
          JSON.stringify({room, update}), limit, deadline, Math.min(room.expires, now + 30000), ids ? JSON.stringify(ids) : '',
          room.run?.next === 'full' ? 1 : 0, replay)
        if (ok === 1) return { room, result }
        if (ok === -1) throw new Refusal('All rooms busy. Try again shortly or play solo.')
        if (ok === -3) throw new Refusal('Line has moved.')
        if (ok === -2) throw new Refusal('late')
      }
      throw new Refusal('Room busy. Please retry.')
    },
    close() { db.disconnect(); sub.disconnect() },
  }
  return Object.assign(store, queueStore(db, keys, limit, connect, store.change))
}
