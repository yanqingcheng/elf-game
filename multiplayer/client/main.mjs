import { frameAt } from '../../single-player/rhythm/timeline.mjs'
import { controls, describe, mission, paperName, response } from '../../single-player/guidance.mjs'
import { beats, estimate, judge, timing } from '../time.mjs'
import { soundtrack } from './audio.mjs'
import { crew } from './crew.mjs'

const $ = id => document.getElementById(id)
const set = (id, text) => { if ($(id).textContent !== String(text)) $(id).textContent = text }
const keys = { arrowleft:'left',arrowright:'right',arrowup:'up',arrowdown:'down',' ':'use',f:'throw',u:'unwrap' }
const sound = soundtrack()
const endpoint = location.protocol === 'https:' ? 'wss://shipmas-coop.vercel.app/api/ws' : 'ws://' + location.host + '/api/ws'
let ws, me, state, clock, draw, playing, ping, animation, used = -1, until = 0, resynced
let reconnects = 0, errors = 0, misses = 0, local = [], remote = []
let room = location.hash.slice(1)
const elapsed = () => performance.now() + clock.offset - state.run.zero
function show(id) {
  for (const page of document.querySelectorAll('main')) page.hidden = page.id !== id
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
  $('begin').disabled = !ready
  set('note',!clock ? 'Tuning the bells…' : online < 2 ? 'Send the invite to a friend.' :
    !ready ? 'Waiting for everyone to get ready…' : host ? 'All ready! Tap as the lights meet.' : 'Ready! Waiting for the host.')
  stats()
}
function stop() {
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
function sync() {
  ping = []
  send('ping',{echo:performance.now()})
}
function connect() {
  stop()
  show('waiting')
  set('note','Connecting to the workshop…')
  $('retry').hidden = $('invite').hidden = $('begin').hidden = true
  clock = state = null
  const socket = ws = new WebSocket(endpoint)
  const audio = sound.unlock()
  let failed = false
  const timeout = setTimeout(() => { if (socket === ws && !clock) socket.close() }, 15000)
  socket.onopen = () => {
    if (ws !== socket) return
    send(room ? 'join':'create', { room, token:me?.token })
  }
  socket.onmessage = async event => {
    if (socket !== ws) return
    const m = JSON.parse(event.data)
    if (m.type === 'welcome') {
      me = m
      room = m.room
      history.replaceState(null,'',location.pathname+location.search+'#'+room)
      $('link').value = location.href
      await audio
      if (ws === socket) sync()
    }
    if (m.type === 'pong') {
      const now = performance.now()
      ping.push({ rtt:now-m.echo, offset:m.now-(now+m.echo)/2 })
      if (ping.length < 12) return send('ping',{echo:now})
      clearTimeout(timeout)
      const first = !clock
      clock = estimate(ping)
      reconnects = 0
      if (first) {
        send('ready')
        refresh()
      } else if (playing && elapsed() < timing.shipping.start) sound.start(elapsed())
    }
    if (m.type === 'state') {
      if (state && m.seq < state.seq) return
      state = m
      refresh()
    }
    if (m.type === 'intent' && m.run === playing && m.seat !== me.seat && m.beat > state.view.beat) {
      draw.predict(m)
      requestAnimationFrame(() => { if (playing === m.run) remote.push(Math.round(elapsed()-beats[m.beat])) })
    }
    if (m.type === 'reject' && m.run === playing) {
      errors++
      draw.confirm(state.view)
      flash('Missed · '+m.reason,true)
    }
    if (m.type === 'error') {
      failed = true
      error(m.reason)
    }
  }
  socket.onclose = () => {
    clearTimeout(timeout)
    if (socket !== ws || failed) return
    error('Lost the workshop. Trying to reconnect…')
    if (me && ++reconnects < 4) setTimeout(() => { if (ws === socket) connect() },450*reconnects)
    else set('note','Could not connect. Retry or play solo.')
  }
}

function refresh() {
  if (!state || !clock) return
  const {run,view,events} = state
  if (!view || !run || (!playing && view.phase === 'finished')) return waiting()
  if (playing !== run.id) {
    stop()
    show('game')
    playing = run.id
    used = -1
    local = []
    remote = []
    errors = misses = until = 0
    resynced = false
    draw = crew($('floor'),$('sprites'),$('stations'),$('poses'))
    sound.start(elapsed())
    animation = requestAnimationFrame(tick)
  }
  draw.confirm(view, events)
  for (const input of state.pending) draw.predict(input)
  const hint = controls(view)
  const {elf, score} = view
  const order = view.sleigh?.order
  set('score',score)
  set('hint', order ? '' : mission(view))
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
    const reply = response(view, mine[0].type === 'blocked' ? elf.facing : '', mine)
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
  const frame = frameAt(ms,{usedBeat:used,lateMs:ms>=timing.shipping.start?72:90})
  if (frame.phase === 'finish' && state.view.phase === 'finished') {
    stop()
    show('finish')
    set('result',state.view.score ? 'Shipmas saved!' : 'The sleigh flew off!')
    set('tally',state.view.score+' team bells · '+state.run.roster.length+' elves')
    set('tip',state.view.score ? 'You did it together!' : 'Face the arch and load a matching gift.')
    return
  }
  if (frame.phase === 'warning' && !resynced) { resynced = true; sync() }
  const count = frame.phase === 'warning' ? 'THE SLEIGHS ARE COMING' : frame.count
  $('count').hidden = !count
  set('count', count || '')
  set('phase', {ready:'Ready',stocking:'Stocking',warning:'Hold tight',countIn:'Ready',shipping:'Shipping',finish:'Finishing'}[frame.phase])
  const remaining = frame.phase === 'stocking' ? 16-frame.beat : frame.phase === 'shipping' ? 48-frame.beat : 0
  set('remaining',remaining ? remaining+' beats' : '')
  $('lights').style.setProperty('--pulse', Math.max(frame.lead,frame.pulse))
  $('lights').style.setProperty('--travel',frame.travel)
  $('game').classList.toggle('open',frame.open)
  if (performance.now()>until-475) delete $('lights').dataset.flash
  if (performance.now()>until) {
    $('feedback').classList.remove('miss')
    set('feedback',remaining ? 'Tap as the lights meet' : 'Wait for the downbeat')
  }
  draw.draw(frame)
  animation = requestAnimationFrame(tick)
}
function tap(action, stamp) {
  if (!playing) return
  const {beat,error,reason} = judge(stamp+clock.offset-state.run.zero)
  if (reason === 'frozen') return
  if (reason || beat <= used) {
    misses++
    return flash(reason ? 'Too '+reason : 'One tap per beat',true)
  }
  used = beat
  draw.predict({seat:me.seat,action})
  send('tap',{run:playing,beat,error,action})
  flash('On beat!')
  requestAnimationFrame(() => local.push(Math.round(performance.now()-stamp)))
}
function leave() {
  send('leave')
  ws?.close()
  ws = me = state = null
  stop()
  history.replaceState(null,'',location.pathname)
  room = ''
  set('start','Create room')
  show('home')
}
$('start').onclick = connect
$('invite').onclick = async () => {
  try { await navigator.clipboard.writeText($('link').value); set('invite','Link copied!') }
  catch { $('link').hidden = false; $('link').select() }
}
$('begin').onclick = () => send('start',{tutorial:true})
$('retry').onclick = () => { ws?.close(); connect() }
$('quit').onclick = $('back').onclick = $('leave').onclick = leave
$('again').onclick = () => { show('waiting'); waiting(); send('ready') }
$('test').onclick = async () => { await sound.unlock(); stats() }
$('sound').onclick = () => { $('sound').setAttribute('aria-pressed',String(!sound.mute())); stats() }
$('help').onclick = () => $('guide').showModal()
document.addEventListener('keydown', e => {
  const action = keys[e.key.toLowerCase()]
  if (!playing || !action || e.altKey || e.ctrlKey || e.metaKey) return
  e.preventDefault()
  if (!e.repeat) tap(action,e.timeStamp)
})
for (const b of document.querySelectorAll('[data-action]')) {
  b.onpointerdown = e => { if (!e.button) { e.preventDefault(); tap(b.dataset.action,e.timeStamp) } }
  b.onclick = e => { if (!e.detail) tap(b.dataset.action,e.timeStamp) }
}
await Promise.all(['sprites','poses','stations'].map(id => $(id).decode()))
set('start',room ? 'Join room' : 'Create room')
$('start').disabled = false
