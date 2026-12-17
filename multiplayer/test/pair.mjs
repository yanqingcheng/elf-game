import assert from 'node:assert/strict'
import { WebSocket } from 'ws'
import { once } from 'node:events'

export async function connect(url, origin) {
  const ws = new WebSocket(url, { origin })
  const history = []
  const waiting = new Set()
  ws.on('message', data => {
    const msg = JSON.parse(data.toString())
    history.push(msg)
    for (const listener of waiting) listener(msg)
  })
  ws.on('close', (code, reason) => {
    for (const listener of waiting) listener({ type:'error', reason: code + ' ' + reason.toString() })
  })
  await once(ws,'open')
  function until(match, deadline = 6000) {
    return new Promise((resolve,reject) => {
      const timer = setTimeout(() => {
        waiting.delete(check)
        reject(new Error('Timeout, received ' + history.slice(-5).map(m => m.type)))
      }, deadline)
      function check(msg) {
        if (!match(msg) && msg.type !== 'error') return
        waiting.delete(check)
        clearTimeout(timer)
        if (match(msg)) resolve(msg)
        else reject(new Error(msg.reason))
      }
      waiting.add(check)
    })
  }
  function send(type, fields = {}) { ws.send(JSON.stringify({ type, ...fields })) }
  return { ws, send, history, until }
}

export async function pair(url, origin) {
  const a = await connect(url, origin)
  const b = await connect(url, origin)
  try {
    a.send('create')
    const host = await a.until(m => m.type === 'welcome')
    b.send('join',{ room:host.room })
    const guest = await b.until(m => m.type === 'welcome')
    assert.notEqual(host.token, guest.token)
    assert.notEqual(host.seat, guest.seat)
    a.send('ready')
    b.send('ready')
    await a.until(m => m.type === 'state' && m.seats.length === 2 && m.seats.every(s => s.ready))
    a.send('start')
    const {run} = await b.until(m => m.run?.zero)
    console.log(host.mode, host.region, 'two joined')
    await new Promise(resolve => setTimeout(resolve, Math.max(0,run.zero-Date.now())))
    a.send('tap',{run:run.id,beat:0,action:'up',error:0})
    await b.until(m => m.type === 'intent' && m.seat === 0)
    console.log('peer received step',Date.now()-run.zero)
    const result = await b.until(m => m.view?.beat === 0)
    assert.equal(result.view.elves[0].y,3)
    assert.equal(result.view.elves[1].y,4)
    console.log('confirmed', result.view.beat, 'elapsed', Date.now()-run.zero)
  } finally {
    for (const c of [a,b]) { c.send('leave'); c.ws.close() }
  }
}
