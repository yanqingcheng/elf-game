// Run against a dedicated staging service. Each visitor owns a separate socket.
import { WebSocket } from 'ws'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { createService } from '../server/socket.mjs'
import { redisStore } from '../server/redis.mjs'
import { beats } from '../time.mjs'

const count = Number(process.env.PLAYERS || 100)
const clients = [], servers = [], shifts = new Map(), errors = []
const target = process.env.WS_URL
const origin = process.env.GAME_ORIGIN || 'http://localhost'
const namespace = 'shipmas:rehearsal:'+Date.now()+':'
const started = Date.now()
let returned = 0, peak = 0, pending = 0, firstWait = 0, peakCrowd = 0
const row = (...args) => console.log(((Date.now()-started)/1000).toFixed(1)+'s',...args)
function send(ws,type,fields={}) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({type,...fields}))
}
let running = true
async function visitor(index) {
  const endpoint = target || 'ws://127.0.0.1:'+servers[index%servers.length].address().port+'/api/ws'
  const ws = new WebSocket(endpoint, {origin})
  const client = { ws, index, beat:-1, received:0, sent:0, seen:new Set() }
  clients.push(client)
  ws.on('error',e => errors.push(e.message))
  ws.on('close',code => { if (running) errors.push('closed '+index+' '+code) })
  ws.on('message',raw => {
    const m = JSON.parse(raw)
    if (m.type === 'error' || m.type === 'reject') errors.push(index+' '+m.reason)
    if (m.type === 'entered') {
      if (client.room) pending--
      return
    }
    if (m.type === 'lodge') {
      client.lobby=m
      peakCrowd=Math.max(peakCrowd,m.online)
      if (m.active===24 && !firstWait) firstWait=m.total
      if (!client.returned && m.result) {
        if (m.result.round !== client.run || client.beat!==47) errors.push('bad result '+index)
        client.returned=true
        returned++
        if (returned%8===0 || returned===count) row('returned',returned)
      }
    }
    if (m.type === 'welcome') {
      if (client.room) errors.push('double seat '+index)
      client.room=m.room
      client.seat=m.seat
      pending++
      peak=Math.max(peak,pending)
    }
    if (m.type === 'intent') {
      if (m.run!==client.run) errors.push('wrong run '+index)
      client.received++
    }
    if (m.type !== 'state' || !m.run) return
    if (!client.run) {
      client.run=m.run.id
      if (!shifts.has(client.run)) {
        shifts.set(client.run,{players:[],views:new Map(),size:m.run.roster.length})
        row('started',shifts.size,'crew',m.run.roster.length,'playing',pending)
      }
      shifts.get(client.run).players.push(index)
      for (let beat=0;beat<beats.length;beat++) {
        if ((index+beat)%9===0) continue
        setTimeout(()=>{
          const action=['up','left','use','right','down','up','right','left','throw','use'][(index+beat)%10]
          client.sent++
          send(ws,'tap',{run:m.run.id, action,beat,error:0})
        },Math.max(0,m.run.zero+beats[beat]-Date.now()))
      }
    }
    const v = m.view
    if (!v || m.run.id !== client.run) return errors.push('roster mismatch '+index)
    if (v.beat>client.beat+1) errors.push('missed state '+index+' '+v.beat)
    client.beat=v.beat
    if (v.beat<0 || client.seen.has(v.beat)) return
    client.seen.add(v.beat)
    const ids=[...v.gifts,...v.elves.map(e=>e.held).filter(Boolean)].map(g=>g.id)
    if (new Set(ids).size!==ids.length) errors.push('duplicate gift')
    const snapshot=JSON.stringify([v.gifts,v.elves,v.score,v.phase])
    const states=shifts.get(client.run).views
    if (states.has(v.beat) && states.get(v.beat)!==snapshot) errors.push('divergence '+index)
    states.set(v.beat,snapshot)
  })
  await once(ws,'open')
  send(ws,'lodge')
}
try {
  if (!target) {
    for (let i=0;i<2;i++) {
      const service=createService({store:redisStore(process.env.REDIS_URL || 'redis://127.0.0.1:6386',3,namespace), origins:[origin]})
      service.listen(0,'127.0.0.1')
      servers.push(service)
      await once(service,'listening')
    }
  }
  for(let i=0;i<count;i+=10) await Promise.all(Array.from({length:Math.min(10,count-i)},(_,j)=>visitor(i+j)))
  const deadline=Date.now()+15000
  while (!clients.every(c=>c.lobby) && !errors.length && Date.now()<deadline) await wait(100)
  row('connected',clients.filter(c=>c.lobby).length,'errors',errors.slice(0,3))
  assert.equal(clients.filter(c=>c.lobby).length,count)
  for(const c of clients) {
    send(c.ws,'walk',{x:(c.index%10)/10,y:Math.floor(c.index/10)/10,look:c.index%3})
    send(c.ws,'queue')
    await wait(3)
  }
  while (returned<count && Date.now()-started<190000 && errors.length<50) await wait(250)
  const sent=clients.reduce((a,c)=>a+c.sent,0)
  const relays=clients.reduce((a,c)=>a+c.received,0)
  const expected=clients.reduce((a,c)=>a+c.sent*(shifts.get(c.run)?.size||0),0)
  row({count,returned,peak,peakCrowd,firstWait,sent,relays,expected,errors:errors.length,examples:errors.slice(0,6)})
  assert.equal(returned,count)
  assert.equal(peak,Math.min(24,count))
  assert.equal(peakCrowd,count)
  assert.equal(relays,expected)
  assert.equal(errors.length,0)
  for(const c of clients) assert.equal(c.seen.size,48)
  for(const shift of shifts.values()) assert.equal(shift.players.length,shift.size)
} finally {
  running=false
  for(const c of clients) c.ws.close()
  for(const server of servers) server.close()
}
