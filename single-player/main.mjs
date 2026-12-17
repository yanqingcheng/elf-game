import { createRhythm } from './rhythm/index.mjs'
import { createBoard } from './board.mjs'
import { createRound } from './round.mjs'
import { controls, describe, mission, paperName } from './guidance.mjs'

const $ = id => document.getElementById(id)
const rhythm = createRhythm()
const keys = { ArrowLeft:'left', ArrowRight:'right', ArrowDown:'down', ArrowUp:'up', ' ':'use', f:'throw', u:'unwrap' }
const misses = { early:'Too early', late:'Too late', used:'One tap per beat' }
const phases = { ready:'Get ready', stocking:'Stocking', warning:'Hold tight', countIn:'Get ready', shipping:'Shipping' }
const bestKey = 'shipmas-dispatch-best'
let round, draw, animation, lastView, muted = false, run = 0, best = 0
let until = 0, flashUntil = 0
try { best = Number(sessionStorage.getItem(bestKey)) || 0 } catch {}

function setText(id, value) {
  const el = $(id)
  if (el.textContent !== String(value)) el.textContent = value
}

function screen(id) {
  for (const name of ['home','game','finish']) $(name).hidden = name !== id
  document.body.classList.toggle('playing', id === 'game')
  if (id === 'game') $('soundSlot').append($('sound'))
  else document.body.prepend($('sound'))
}

function tap(action, stamp) {
  if ($('game').hidden || !round) return
  const hit = rhythm.judge(stamp)
  if (hit.reason === 'frozen') return
  const reply = hit.accepted ? round.act(hit.beat, action) : { type: hit.reason, text: misses[hit.reason] }
  const failed = !hit.accepted || reply.type === 'reject' || reply.type === 'blocked'
  if (reply.type === 'deliver') rhythm.bell()
  setText('feedback', reply.text)
  $('lights').dataset.flash = failed ? 'miss' : 'hit'
  $('lights').querySelector('b').textContent = failed ? '✕' : '✓'
  $('feedback').classList.toggle('miss', failed)
  until = performance.now() + (failed || reply.type === 'deliver' ? 1350 : 850)
  flashUntil = performance.now() + 215
}

function update(view) {
  const { elf, sleigh, score } = view
  const order = sleigh?.order
  const hint = controls(view)
  setText('score', score)
  $('score').setAttribute('aria-label', score === 1 ? '1 bell' : score + ' bells')
  setText('hint', order ? '' : mission(view))
  $('ticket').hidden = !order
  setText('city', order?.destination || '')
  setText('quantity', order ? order.quantity + ' ' + order.toy : '')
  setText('pattern', order ? paperName[order.paper] : '')
  $('wanted').className = order ? 'sprite ' + order.toy : ''
  $('paper').className = order ? 'sprite ' + order.paper : ''
  setText('verb', hint.use)
  $('use').classList.toggle('dim', !hint.available)
  $('throw').classList.toggle('dim', !hint.canThrow)
  $('held').hidden = !elf.held?.paper
  $('held').firstElementChild.className = 'sprite ' + (elf.held?.paper || '')
  $('floor').setAttribute('aria-label', 'Elf facing ' + elf.facing +
    (elf.held ? ', holding ' + describe(elf.held) : '') + '. Ahead: ' + hint.ahead +
    (hint.reason ? '. ' + hint.reason : ''))
  rhythm.setGifts(elf, view.gifts)
}

function finish(score) {
  best = Math.max(best, score)
  try { sessionStorage.setItem(bestKey, best) } catch {}
  setText('result', ['The sleigh flew off!', 'Shipmas saved!', 'Two sleighs away!', 'All three away!'][score])
  setText('tally', score + (score === 1 ? ' bell' : ' bells') + '  ·  Best ' + best)
  setText('tip', score === 3 ? 'London · Oslo · Paris' : score ? 'Ship early to catch the next sleigh.' : 'Stand by the sleigh to see its order.')
  round = null
  screen('finish')
  $('again').focus({ preventScroll:true })
}

function tick() {
  const frame = rhythm.frame()
  const { view, events } = round.frame(frame)
  if (frame.phase === 'finish') return finish(view.score)

  const remaining = frame.phase === 'shipping' ? 48 - frame.beat : frame.phase === 'stocking' ? 16 - frame.beat : 0
  setText('phase', phases[frame.phase])
  setText('remaining', remaining ? remaining + (remaining === 1 ? ' beat' : ' beats') : '')
  const cue = frame.phase === 'warning' ? 'THE SLEIGHS ARE COMING' : frame.count
  $('count').hidden = !cue
  setText('count', cue || '')
  $('lights').style.setProperty('--pulse', Math.max(frame.lead, frame.pulse))
  $('lights').style.setProperty('--travel', frame.travel)
  $('game').classList.toggle('open', frame.open)
  const now = performance.now()
  if (now >= flashUntil && $('lights').dataset.flash) {
    delete $('lights').dataset.flash
    $('lights').querySelector('b').textContent = '✦'
  }
  if (!remaining || now >= until) {
    $('feedback').classList.remove('miss')
    setText('feedback', !remaining ? 'Wait for the downbeat' :
      view.score && !view.sleigh && !view.incomingSleigh ? 'Enjoy the finale!' : 'Tap as the lights meet')
  }
  if (lastView !== view) update(view)
  lastView = view
  draw(view, frame, events)
  animation = requestAnimationFrame(tick)
}

async function start() {
  const current = ++run
  const seed = new URLSearchParams(location.search).get('seed')
  const game = createRound(/^\d{1,10}$/.test(seed) && Number(seed) <= 0xffffffff
    ? Number(seed) : crypto.getRandomValues(new Uint32Array(1))[0])
  screen('game')
  rhythm.stop()
  lastView = null
  until = flashUntil = 0
  setText('phase', 'Tuning up…')
  setText('remaining', '')
  setText('feedback', 'Get ready for three bells')
  $('game').classList.remove('open')
  $('count').hidden = true
  draw = createBoard($('floor'), $('sprites'), $('stations'), $('poses'))
  const frame = rhythm.frame()
  const { view } = game.frame(frame)
  update(view)
  draw(view, frame)
  await rhythm.start()
  if (current !== run) return
  round = game
  tick()
}

$('start').onclick = $('again').onclick = start
$('quit').onclick = $('back').onclick = () => {
  run++
  round = null
  cancelAnimationFrame(animation)
  rhythm.stop()
  screen('home')
  $('start').focus({ preventScroll:true })
}
$('help').onclick = () => {
  $('guide').showModal()
  $('guide').scrollTop = 0
}
$('sound').onclick = () => {
  muted = !muted
  rhythm.setMuted(muted)
  $('sound').setAttribute('aria-pressed', String(!muted))
}
for (const button of document.querySelectorAll('[data-action]')) {
  button.onpointerdown = event => {
    if (event.button !== 0) return
    event.preventDefault()
    tap(button.dataset.action, event.timeStamp)
  }
  button.onclick = event => {
    if (event.detail === 0) tap(button.dataset.action, event.timeStamp)
  }
}
document.addEventListener('keydown', event => {
  const action = keys[event.key] || keys[event.key.toLowerCase()]
  if (!action || $('game').hidden || event.ctrlKey || event.metaKey || event.altKey) return
  if (event.key === ' ' && event.target.matches('button:focus-visible')) return
  event.preventDefault()
  if (!event.repeat) tap(action, event.timeStamp)
})
Promise.all([$('sprites').decode(), $('stations').decode(), $('poses').decode()]).then(() => {
  setText('start', '▶  Play solo')
  $('start').disabled = false
}).catch(() => { setText('start', 'Reload to try again') })
