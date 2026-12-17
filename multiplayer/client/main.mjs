import { beatInput } from './input.mjs'
import { frameAt } from '../../single-player/rhythm/timeline.mjs'
import { controls, describe, mission, paperName, response } from '../../single-player/guidance.mjs'
import { cueTiming, schedule } from '../time.mjs'
import * as full from '../../shared/full.mjs'
import { clockSync } from './clock.mjs'
import { soundtrack } from './audio.mjs'
import { crew } from './crew.mjs'

const $ = id => document.getElementById(id)
const set = (id, text) => { if ($(id).textContent !== String(text)) $(id).textContent = text }
const keys = { arrowleft:'left',arrowright:'right',arrowup:'up',arrowdown:'down',' ':'use',f:'throw',u:'unwrap' }
const sound = soundtrack()
const endpoint = location.protocol === 'https:' ? 'wss://shipmas-coop.vercel.app/api/ws' : 'ws://' + location.host + '/api/ws'
let ws, me, state, clock, draw, playing, animation, input, until = 0, resynced
let reconnects = 0, errors = 0, misses = 0, local = [], remote = []
let room = location.hash.slice(1)
let length = 'short', layout, ticket, hintText
let audience = false, lastLodge, queued = false
const plaza = $('plaza')
function post(message) { plaza.contentWindow?.postMessage(message,location.origin) }
window.addEventListener('message',event => {
  if (!audience || event.origin !== location.origin || event.source !== plaza.contentWindow) return
  const m = event.data
  if (m?.type === 'lodge-ready' && lastLodge) post(lastLodge)
  if (m?.type === 'reconnect') { ws?.close(); connect() }
  if (me || playing) return
  if (m?.type === 'walk') send('walk',{x:m.x,y:m.y,look:m.look})
  if (m?.type === 'spectate' && typeof m.active === 'boolean') send('spectate',{active:m.active})
  if (m?.type === 'queue' || m?.type === 'unqueue') {
    queued = m.type === 'queue'
    if (clock) send(m.type,{full:true})
  }
})
const elapsed = () => performance.now() + clock.offset - state.run.zero
function show(id) {
  for (const page of document.querySelectorAll('main')) page.hidden = page.id !== id
  $('sound').hidden = id === 'lounge'
  document.body.classList.toggle('playing', id === 'game')
  if (id === 'game') $('soundSlot').append($('sound'))
  else document.body.prepend($('sound'))
}
function send(type, fields = {}) {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type, ...fields }))
}
function stats() {
  if (clock) set('stats','WS · ' + sound.state() + ' · RTT ' + Math.round(clock.rtt) + ' ms · ±' + Math.ceil(clock.uncertainty) + ' ms')
}
function waiting() {
  if (!state || !me) return
  const {seats,capacity} = state
  const host = seats[0]?.id === me.seat
  const online = seats.filter(s => s.online).length
  const ready = seats.length > 1 && seats.every(s => s.ready && s.online)
  set('heading', host ? 'Gather your elves' : 'You’re on the team!')
  set('people',online+' / '+capacity+' elves · You’re #'+(me.seat+1))
  $('roster').replaceChildren(...seats.map(s => {
    const badge = document.createElement('span')
    badge.textContent = s.id+1
    badge.classList.toggle('me', s.id === me.seat)
    badge.classList.toggle('ready', s.ready && s.online)
    return badge
  }))
  $('invite').hidden = false
  $('begin').hidden = !host
  const compatible = seats.every(s => s.full)
  $('begin').disabled = !ready || !compatible
  set('note',!clock ? 'Tuning the bells…' : online < 2 ? 'Send the invite to a friend.' :
    !ready ? 'Waiting for everyone to get ready…' : !compatible ? 'Everyone needs to reload for Level 2.' :
    host ? 'Tutorial, then Level 2 · About 3 min' : 'Ready! The host starts both levels.')
  stats()
}
function stop() {
  input?.clear()
  input = null
  playing = null
  cancelAnimationFrame(animation)
  sound.stop()
}
function error(reason) {
  stop()
  show('waiting')
  set('heading','Connection paused')
  set('note',reason)
  $('retry').hidden = false
  $('begin').hidden = $('invite').hidden = true
}
const sync = clockSync(echo => send('ping',{echo}))
function connect() {
  sync.cancel()
  stop()
  lastLodge = null
  queued = false
  show(audience ? 'lounge' : 'waiting')
  set('note','Connecting to the workshop…')
  set('invite','Copy invite link')
  $('link').hidden = true
  $('roster').replaceChildren()
  set('people','')
  set('stats','')
  $('retry').hidden = $('invite').hidden = $('begin').hidden = true
  clock = state = null
  const socket = ws = new WebSocket(endpoint)
  const audio = sound.unlock()
  let failed = false
  const timeout = setTimeout(() => { if (socket === ws && !clock) socket.close() }, 15000)
  socket.onopen = () => {
    if (ws !== socket) return
    send(room ? 'join' : audience ? 'lodge':'create', { room, token:me?.token, full:true })
  }
  socket.onmessage = async event => {
    if (socket !== ws) return
    const m = JSON.parse(event.data)
    if (m.type === 'entered') {
      stop()
      state = me = null
      room = ''
      show('lounge')
      if (!clock) sync.start()
    }
    if (m.type === 'spectator' && audience && !me) post(m)
    if (m.type === 'lodge' && !me) {
      lastLodge = m
      post(m)
    }
    if (m.type === 'welcome') {
      me = m
      room = m.room
      if (audience) { queued = false; post({ type:'playing' }) }
      else history.replaceState(null,'',location.pathname+location.search+'#'+room)
      $('link').value = location.href
      if (!clock) sync.start()
    }
    if (m.type === 'pong') {
      const sample = sync.reply(m)
      if (!sample) return
      const first = !clock
      if (first) await audio
      if (ws !== socket || failed || socket.readyState !== WebSocket.OPEN) return
      clearTimeout(timeout)
      const drift = first ? 0 : Math.abs(sample.offset - clock.offset)
      clock = sample
      reconnects = 0
      if (first) {
        if (me) { send('ready',{full:true}); refresh() }
        else if (queued) send('queue',{full:true})
      } else if (playing && drift > 15 && elapsed() < schedule(length).timing.shipping.start) sound.start(elapsed(),length)
    }
    if (m.type === 'state') {
      if (state && m.seq < state.seq) return
      state = m
      refresh()
    }
    if (m.type === 'intent' && m.run === playing && m.seat !== me.seat && m.beat > state.view.beat) {
      draw.predict(m)
      requestAnimationFrame(() => { if (playing === m.run) remote.push(Math.round(elapsed()-schedule(length).beats[m.beat])) })
    }
    if (m.type === 'reject' && m.run === playing) {
      errors++
      draw.reject(state.view, m.beat)
      if (!input.reject(m.beat, m.reason, elapsed())) flash('Missed · '+m.reason,true)
    }
    if (m.type === 'error') {
      if (m.command === 'start' && me) {
        waiting()
        set('note',m.reason)
        return
      }
      failed = true
      // A private invite can be reused after a seat expires. Public crews
      // must go back through the lodge to be assigned another seat.
      if (m.reason === 'Your seat expired.' || (audience && m.reason.startsWith('Room expired.'))) {
        me = null
        if (audience) room = ''
      }
      error(m.reason)
    }
  }
  socket.onclose = () => {
    clearTimeout(timeout)
    if (socket !== ws) return
    sync.cancel()
    if (failed) return
    if (audience && !me) {
      post({type:'disconnected'})
      return
    }
    error('Lost the workshop. Trying to reconnect…')
    if (me && ++reconnects < 4) setTimeout(() => { if (ws === socket) connect() },450*reconnects)
    else set('note','Could not connect. Retry or play solo.')
  }
}

function refresh() {
  if (!state || !clock) return
  const {run,view,events} = state
  if (!view || !run || (!playing && view.phase === 'finished' && !run.next)) return waiting()
  if (playing !== run.id) {
    stop()
    show('game')
    playing = run.id
    length = run.length ?? 'short'
    layout = length === 'full' ? full : undefined
    ticket = null
    $('game').dataset.level = length
    input = beatInput(schedule(length), submitTap, showBuffered)
    local = []
    remote = []
    errors = misses = until = 0
    resynced = false
    draw = crew($('floor'),$('sprites'),$('stations'),$('poses'),{length,extras:$('extras')})
    sound.start(elapsed(),length)
    animation = requestAnimationFrame(tick)
  }
  draw.confirm(view, events)
  input.confirm(view.beat)
  for (const intent of state.pending) {
    if (intent.seat === me.seat) input.confirm(intent.beat)
    draw.predict(intent)
  }
  const hint = controls(view,layout)
  const {elf, score} = view
  if (!view.sleigh || view.sleigh.order || events.some(e => e.type === 'deliver' || e.type === 'arrive')) {
    ticket = view.sleigh?.order
  }
  const order = ticket
  set('score',score + (run.banked ?? 0))
  hintText = order ? '' : mission(view,layout)
  set('hint',hintText)
  $('ticket').hidden = !order
  set('city',order?.destination || '')
  set('quantity',order ? order.quantity+' '+order.toy : '')
  set('pattern',paperName[order?.paper] || '')
  $('wanted').className = order ? 'sprite '+order.toy : ''
  $('paper').className = order ? 'sprite '+order.paper : ''
  set('verb',hint.use)
  $('use').classList.toggle('dim',!hint.available)
  $('throw').classList.toggle('dim',!hint.canThrow)
  $('held').hidden = !elf.held?.paper
  $('held').firstElementChild.className = 'sprite '+(elf.held?.paper || '')
  $('floor').setAttribute('aria-label', 'Your elf '+(elf.seat+1)+' at '+elf.x+', '+elf.y+' facing '+elf.facing+
    (elf.held ? ', holding '+describe(elf.held) : '')+'. Ahead: '+hint.ahead+
    '. Team: '+view.elves.map(e => (e.seat+1)+' at '+e.x+', '+e.y).join('. '))
  sound.mix(view)
  const mine = events.filter(e => e.seat === me.seat)
  if (events.some(e=>e.type==='deliver')) {
    sound.bell([784,988,1175,1568])
    flash('Shipped! +1 team bell')
  } else if (mine.some(e=>e.type==='bump')) flash('Bump! Check the floor',true)
  else if (mine.length) {
    const reply = response(view, mine[0].action, mine, layout)
    if (reply?.text) flash(reply.text,['blocked','reject'].includes(reply.type))
  }
}
function flash(text,miss=false) {
  set('feedback',text)
  $('feedback').classList.toggle('miss',miss)
  $('lights').dataset.flash = miss ? 'miss':'hit'
  until = performance.now()+700
}
function tick() {
  const ms = elapsed()
  input.advance(ms)
  const frame = frameAt(ms, { ...cueTiming(ms,length), usedBeat: input.used })
  if (frame.phase === 'finish' && state.view.phase === 'finished' && !state.run.next) {
    stop()
    if (audience) return
    show('finish')
    const bells = state.view.score + (state.run.banked ?? 0)
    set('result',bells ? 'Shipmas saved!' : 'The sleigh flew off!')
    set('tally',bells+' team bell'+(bells === 1 ? '' : 's')+' · '+state.run.roster.length+' elves')
    set('tip',length === 'full' ? 'Tutorial '+state.run.banked+' · Level 2 '+state.view.score :
      'Face the arch and load a matching gift.')
    return
  }
  if (frame.phase === 'warning' && !resynced) { resynced = true; sync.start() }
  const opening = frame.phase === 'ready'
  const count = frame.phase === 'warning' ? 'THE SLEIGHS ARE COMING' :
    frame.count ?? (opening ? (length === 'full' ? 'LEVEL 2 · FULL SHIFT' : 'LEVEL 1 · TUTORIAL') : null)
  set('hint',opening && length === 'full' ? 'Four toys · Four papers · Two arches' :
    ['warning','countIn'].includes(frame.phase) ? 'Three knocks, then a faster beat' : hintText)
  $('game').classList.toggle('frozen',!['stocking','shipping'].includes(frame.phase))
  $('count').hidden = !count
  set('count', count || '')
  set('phase', {ready:'Ready',stocking:'Stocking',warning:'Hold tight',countIn:'Ready',shipping:'Shipping',finish:'Finishing'}[frame.phase])
  const { remaining } = frame
  set('remaining', remaining ? remaining + (remaining === 1 ? ' beat' : ' beats') : '')
  $('lights').style.setProperty('--pulse', Math.max(frame.lead,frame.pulse))
  $('lights').style.setProperty('--travel',frame.travel)
  $('game').classList.toggle('open',frame.open)
  if (performance.now()>until-475) delete $('lights').dataset.flash
  if (performance.now()>until) {
    $('feedback').classList.remove('miss')
    set('feedback',remaining ? 'Tap anytime · One action per beat' : 'Wait for the downbeat')
  }
  draw.draw(frame)
  animation = requestAnimationFrame(tick)
}
const buttons = new Map([...document.querySelectorAll('[data-action]')].map(b => [b.dataset.action,b]))
function showBuffered(action) {
  for (const [key, button] of buttons) button.toggleAttribute('data-buffered', key === action)
  if (!action) return
  const label = action === 'use' ? $('verb').textContent : buttons.get(action).getAttribute('aria-label')
  flash('Next beat · ' + (label || (action === 'throw' ? 'Throw' : 'Unwrap')))
}
function submitTap(intent) {
  draw.predict({seat:me.seat,...intent})
  send('tap',{run:playing,...intent})
  flash('On beat!')
}
function tap(action, stamp) {
  if (!playing) return
  if (stamp > 1e12) stamp -= performance.timeOrigin
  input.press(action, stamp + clock.offset - state.run.zero)
  requestAnimationFrame(() => local.push(Math.round(performance.now()-stamp)))
}
function leave() {
  sync.cancel()
  if (me) send('leave')
  audience = queued = false
  lastLodge = null
  plaza.removeAttribute('src')
  ws?.close()
  ws = me = state = null
  stop()
  history.replaceState(null,'',location.pathname)
  room = ''
  set('start','Create private room')
  $('lodge').hidden = false
  $('start').className = 'secondary'
  show('home')
}
$('start').onclick = connect
$('lodge').onclick = () => {
  audience = true
  plaza.src = '../lobby/?live=1'
  connect()
}
$('exitLodge').onclick = leave
$('invite').onclick = async () => {
  try { await navigator.clipboard.writeText($('link').value); set('invite','Link copied!') }
  catch { $('link').hidden = false; $('link').select() }
}
$('begin').onclick = () => {
  $('begin').disabled = true
  send('start',{tutorial:true,full:true})
}
$('retry').onclick = () => { ws?.close(); connect() }
$('quit').onclick = $('back').onclick = $('leave').onclick = leave
$('again').onclick = () => { show('waiting'); waiting(); send('ready',{full:true}) }
$('test').onclick = async () => { await sound.unlock(); stats() }
$('sound').onclick = () => { $('sound').setAttribute('aria-pressed',String(!sound.mute())); stats() }
$('help').onclick = () => $('guide').showModal()
document.addEventListener('keydown', e => {
  const action = keys[e.key.toLowerCase()]
  if (!playing || !action || e.altKey || e.ctrlKey || e.metaKey || $('guide').open) return
  if (e.key === ' ' && e.target.matches('button:focus-visible')) return
  e.preventDefault()
  if (!e.repeat) tap(action,e.timeStamp)
})
for (const b of buttons.values()) {
  b.onpointerdown = e => { if (!e.button) { e.preventDefault(); tap(b.dataset.action,e.timeStamp) } }
  b.onclick = e => { if (!e.detail) tap(b.dataset.action,e.timeStamp) }
}
try {
  await Promise.all(['sprites','poses','stations','extras'].map(id => $(id).decode()))
  set('start',room ? 'Join room' : 'Create private room')
  $('lodge').disabled = false
  $('lodge').hidden = !!room
  if (room) $('start').className = 'primary'
} catch {
  $('lodge').hidden = true
  set('start','Reload to try again')
  $('start').onclick = () => location.reload()
  $('start').className = 'primary'
}
$('start').disabled = false
