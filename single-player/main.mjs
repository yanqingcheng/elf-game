import { BOARD, createGame, playerView, step } from '../shared/rules.mjs'
import { createRhythm } from './rhythm/index.mjs'
import { createBoard } from './board.mjs'

const $ = id => document.getElementById(id)
const rhythm = createRhythm()
const keys = { ArrowLeft:'left', ArrowRight:'right', ArrowDown:'down', ArrowUp:'up', ' ':'use', f:'throw', u:'unwrap' }
const descriptions = { bear:'bear', train:'train', red:'red stripes', blue:'blue dots' }
const label = gift => descriptions[gift.paper || gift.toy]
const messages = {
  early:'Too early', late:'Too late', used:'One tap per beat', blocked:'Blocked',
  reject:'Wrong parcel! Try again', pickup:'Got it!', wrap:'Wrapped!', unwrap:'Unwrapped!',
  place:'Set down', throw:'Catch!', deliver:'Shipped! +1 bell', move:'On beat!',
}
let state, draw, animation, muted = false, run = 0, best = 0
let events = [], until = 0
try { best = Number(sessionStorage.getItem('shipmas-solo-best')) || 0 } catch {}

function screen(id) {
  for (const name of ['home','game','finish']) $(name).hidden = name !== id
  document.body.classList.toggle('playing', id === 'game')
}

function resolve(beat, action) {
  while (state.beat < beat) {
    const next = state.beat + 1
    const result = step(state, next, next === beat && action ? [{ action }] : [])
    state = result.state
    events.push(...result.events)
    if (result.events.some(e => e.type === 'deliver')) rhythm.bell()
  }
}

function tap(action, stamp) {
  if ($('game').hidden || !state) return
  const hit = rhythm.judge(stamp)
  if (hit.reason === 'frozen') return
  let message = messages[hit.reason]
  if (hit.accepted) {
    resolve(hit.beat, action)
    const event = events.findLast(e => messages[e.type])
    message = ({ wrapped:'Unwrap first', 'no-landing':'No safe landing', empty:'Face a toy', unsafe:'Keep a path clear' })[event?.reason] || messages[event?.type]
  }
  $('feedback').textContent = message
  until = performance.now() + 430
}

function update(view, frame) {
  const { elf, target, sleigh, score } = view
  const facing = p => p.x === target.x && p.y === target.y
  const atRoll = BOARD.stations.some(facing)
  const order = sleigh?.order
  $('score').textContent = score
  $('mission').textContent = score ? 'Sleigh away! Enjoy the music.' : order
    ? order.destination + ' · 1 ' + order.toy + ' · ' + descriptions[order.paper]
    : sleigh ? 'Go to the sleigh to see its order'
    : elf.held?.paper ? 'Remember what’s inside!' : elf.held ? 'Face a paper roll and wrap' : 'Take a toy on the beat'
  $('use').textContent = !elf.held ? 'Take' : facing(BOARD.bay) ? 'Load' : atRoll ? 'Wrap' : 'Place'
  $('held').hidden = !elf.held?.paper
  $('held').firstElementChild.className = 'sprite ' + (elf.held?.paper || '')
  $('floor').setAttribute('aria-label', 'Elf facing ' + elf.facing + (elf.held ? ', holding ' + label(elf.held) : '') +
    '. Ahead: ' + (view.gifts.filter(facing).map(label)[0] || (atRoll ? 'paper roll' : facing(BOARD.bay) ? 'bay' : 'floor')))
  rhythm.setGifts(elf, view.gifts)
}

function tick() {
  const frame = rhythm.frame()
  resolve(frame.closedBeat)
  if (frame.phase === 'finish') {
    best = Math.max(best, state.score)
    try { sessionStorage.setItem('shipmas-solo-best', best) } catch {}
    $('result').textContent = state.score ? 'Shipmas saved!' : 'The sleigh flew off!'
    $('tally').textContent = (state.score ? '1 bell' : '0 bells') + '  ·  Best ' + best
    screen('finish')
    return
  }
  // Show arrival on the downbeat while a late tap can still take that beat.
  const visible = frame.beat > state.beat ? step(state, frame.beat).state : state
  const view = playerView(visible)
  const shipping = frame.phase === 'shipping'
  $('phase').textContent = shipping ? 'Shipping' : frame.phase === 'stocking' ? 'Stocking' : 'Get ready'
  $('remaining').textContent = shipping ? (48-frame.beat)+' beats' : frame.phase === 'stocking' ? (16-frame.beat)+' beats' : ''
  const cue = frame.phase === 'warning' ? 'THE SLEIGHS ARE COMING' : frame.count
  $('count').hidden = !cue
  $('count').textContent = cue || ''
  $('game').style.setProperty('--pulse', Math.max(frame.lead, frame.pulse))
  $('game').style.setProperty('--travel', frame.travel)
  $('game').classList.toggle('open', frame.open)
  if (performance.now() >= until) $('feedback').textContent = 'Tap as the lights meet'
  if (events.length || tick.last !== visible) update(view, frame)
  tick.last = visible
  draw(view, frame, events)
  events = []
  animation = requestAnimationFrame(tick)
}

async function start() {
  const current = ++run
  state = null
  screen('game')
  $('count').hidden = true
  $('feedback').textContent = ''
  const seed = new URLSearchParams(location.search).get('seed')
  const game = createGame(seed && /^\d{1,9}$/.test(seed) ? Number(seed) : crypto.getRandomValues(new Uint32Array(1))[0])
  events = []
  until = 0
  draw = createBoard($('floor'), $('sprites'), $('stations'), $('poses'))
  draw(playerView(game), rhythm.frame())
  await rhythm.start()
  if (current !== run) return
  state = game
  tick()
}

$('start').onclick = $('again').onclick = start
$('quit').onclick = $('back').onclick = () => {
  run++
  cancelAnimationFrame(animation)
  rhythm.stop()
  screen('home')
}
$('help').onclick = () => $('guide').showModal()
$('sound').onclick = () => {
  muted = !muted
  rhythm.setMuted(muted)
  $('sound').setAttribute('aria-pressed', String(!muted))
}
for (const button of document.querySelectorAll('[data-action]')) {
  button.onpointerdown = event => {
    if (event.button === 0) tap(button.dataset.action, event.timeStamp)
  }
  button.onclick = event => {
    if (event.detail === 0) tap(button.dataset.action, event.timeStamp)
  }
}
document.addEventListener('keydown', event => {
  const action = keys[event.key] || keys[event.key.toLowerCase()]
  if (!action || $('game').hidden || event.ctrlKey || event.metaKey || event.altKey) return
  event.preventDefault()
  if (!event.repeat) tap(action, event.timeStamp)
})
Promise.all([$('sprites').decode(), $('stations').decode(), $('poses').decode()]).then(() => {
  $('start').textContent = '▶  Play solo'
  $('start').disabled = false
}).catch(() => { $('start').textContent = 'Reload to try again' })
