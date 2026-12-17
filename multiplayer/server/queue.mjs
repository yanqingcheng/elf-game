import { code } from './room.mjs'
import { returnDelay, timing } from '../time.mjs'
import { shift } from './lodge.mjs'

// Refresh a whole gateway's presence in one request. Walking never enters
// the warehouse input stream. Expired visitors cannot hold a place in line.
const crowd = `
local t = redis.call('TIME')
local now = t[1]*1000 + math.floor(t[2]/1000)
local expired = redis.call('ZRANGEBYSCORE',KEYS[1],'-inf',now-8000,'LIMIT',0,512)
if #expired > 0 then
  redis.call('ZREM',KEYS[1],unpack(expired))
  redis.call('ZREM',KEYS[2],unpack(expired))
  redis.call('ZREM',KEYS[4],unpack(expired))
  redis.call('HDEL',KEYS[3],unpack(expired))
end
-- One multi-member write per structure, not one per visitor.
local visitors = cjson.decode(ARGV[1])
for start=1,#visitors,512 do
  local times, positions = {}, {}
  for i=start,math.min(start+511,#visitors) do
    local v = visitors[i]
    table.insert(times,now)
    table.insert(times,v[1])
    table.insert(positions,v[1])
    table.insert(positions,cjson.encode(v[2]))
  end
  redis.call('ZADD',KEYS[1],unpack(times))
  redis.call('HSET',KEYS[3],unpack(positions))
end
redis.call('ZREMRANGEBYSCORE',KEYS[5],'-inf',now)
local ends = {}
local active = 0
local seated = {}
for _,key in ipairs(redis.call('ZRANGE',KEYS[5],0,-1)) do
  local raw = redis.call('GET',key)
  if raw then
    local room = cjson.decode(raw)
    local count, held = 0, 0
    for _,s in ipairs(room.seats) do
      if s.connection ~= cjson.null then
        count = count+1
        -- A gateway can send a stale presence batch during admission.
        -- The room wins even before that gateway receives its tickets.
        seated[s.connection] = true
      elseif s['until'] ~= cjson.null then held = math.max(held,s['until']) end
    end
    active = active + count
    if count == 0 and held <= now then redis.call('ZREM',KEYS[5],key)
    elseif count == 0 then table.insert(ends,held)
    else
      local finish = room.run and room.run ~= cjson.null and (room.run['end'] or room.run.zero+tonumber(ARGV[2])) or now
      table.insert(ends, room.audience and finish+tonumber(ARGV[3]) or math.max(finish,now+30000))
    end
  end
end
local raw = redis.call('HGETALL',KEYS[3])
local poses = {}
for i=1,#raw,2 do
  local id = raw[i]
  if seated[id] then
    redis.call('ZREM',KEYS[1],id)
    redis.call('ZREM',KEYS[2],id)
    redis.call('ZREM',KEYS[4],id)
    redis.call('HDEL',KEYS[3],id)
  else
    table.insert(poses,id)
    table.insert(poses,raw[i+1])
  end
end
local function waiting(key)
  local ids = redis.call('ZRANGE',key,0,-1)
  local first = now
  if #ids > 0 then first=math.floor(tonumber(redis.call('ZSCORE',key,ids[1]))/1000) end
  return {ids,first}
end
for i=1,4 do redis.call('EXPIRE',KEYS[i],60) end
return {waiting(KEYS[4]),waiting(KEYS[2]),poses,ends,active,now}`

const line = `
if ARGV[2] == 'queue' then
  local t=redis.call('TIME')
  local now=t[1]*1000000+t[2]
  redis.call('ZADD',KEYS[1],math.floor(now/1000),ARGV[1])
  local modern = ARGV[3] == '1'
  redis.call('ZREM',modern and KEYS[2] or KEYS[4],ARGV[1])
  redis.call('ZADD',modern and KEYS[4] or KEYS[2],'NX',now,ARGV[1])
else
  redis.call('ZREM',KEYS[2],ARGV[1])
  redis.call('ZREM',KEYS[4],ARGV[1])
  if ARGV[2] == 'exit' then
    redis.call('ZREM',KEYS[1],ARGV[1])
    redis.call('HDEL',KEYS[3],ARGV[1])
  end
end
return 1`

// Run in the same transaction as the room limit check and initial snapshot.
export const selectCrew = `
if ARGV[8] ~= '' then
  local ids = cjson.decode(ARGV[8])
  local line = ARGV[9] == '1' and KEYS[7] or KEYS[5]
  local front = redis.call('ZRANGE',line,0,#ids-1)
  for i,id in ipairs(ids) do
    if id ~= front[i] then return -3 end
  end
  redis.call('ZREM',KEYS[4],unpack(ids))
  redis.call('ZREM',line,unpack(ids))
  redis.call('HDEL',KEYS[6],unpack(ids))
end`

export function queueStore(db, keys, limit, ready, change) {
  return {
    async line(id, type, both) {
      await ready()
      await db.eval(line,4,...keys,id,type,both ? 1 : 0)
    },
    async crowd(batch) {
      await ready()
      const [current, legacy, raw, ends, active, now] = await db.eval(crowd,5,...keys,
        keys[0].slice(0,-'visitors'.length)+'active', JSON.stringify(batch), timing.shipping.end, returnDelay)
      const poses = []
      for (let i=0; i<raw.length; i+=2) poses.push([raw[i],JSON.parse(raw[i+1])])
      // Already-open tabs cannot render Level 2. Match only compatible
      // browsers during rollout, with one automatic round per admission.
      const lines = [current,legacy].map(([queue,first],i) => ({ queue,first,both:i===0 }))
      return {lines,poses,ends,active,now,limit}
    },
    async match(ids,capacity,both) {
      const id = code()
      return change(id, (_,now) => shift(ids,capacity,now,both,id), true, ids)
    },
  }
}
