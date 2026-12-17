import { createRhythm } from './rhythm/index.mjs'
import { soloTiming } from './rhythm/timeline.mjs'
import { createBoard } from './board.mjs'
import { createRound } from './round.mjs'
import { controls, describe, mission, paperName } from './guidance.mjs'
import * as full from '../shared/full.mjs'

const $ = id => document.getElementById(id)
const rhythm = createRhythm(soloTiming)
rhythm.prepare()
const keys = { ArrowLeft:'left', ArrowRight:'right', ArrowDown:'down', ArrowUp:'up', a:'left', d:'right', s:'down', w:'up', ' ':'use', f:'throw', u:'unwrap' }
const misses = { early:'Early · wait for gold', late:'Late · try the next beat', used:'One tap per beat' }
const phases = { ready:'Get ready', stocking:'Stocking', warning:'Hold tight', countIn:'Get ready', shipping:'Shipping' }
const params = new URLSearchParams(location.search)
const best = { short:0, full:0 }
let round, draw, animation, lastView, muted = false, run = 0, level = 'short'
let until = 0, flashUntil = 0
try {
  for (const key of Object.keys(best)) best[key] = Number(sessionStorage.getItem('shipmas-best-' + key)) || 0
  $('resume').hidden = !sessionStorage.getItem('shipmas-tutorial-complete')
} catch {}
if (params.get('level') === '2') $('resume').hidden = false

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
  // A bad interaction can still be perfectly timed.
  $('lights').dataset.flash = hit.accepted ? 'hit' : 'miss'
  $('lights').querySelector('b').textContent = hit.accepted ? '✓' : '✕'
  $('feedback').classList.toggle('miss', failed)
  until = performance.now() + (!hit.accepted ? 325 : failed || reply.type === 'deliver' ? 900 : 410)
  flashUntil = performance.now() + 115
}

function update(view) {
  const { elf, sleigh, score } = view
  const order = sleigh?.order
  const layout = level === 'full' ? full : undefined
  const hint = controls(view, layout)
  setText('score', score)
  $('score').setAttribute('aria-label', score === 1 ? '1 bell' : score + ' bells')
  setText('hint', order ? '' : mission(view, layout))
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
  const tutorial = level === 'short'
  best[level] = Math.max(best[level], score)
  try {
    sessionStorage.setItem('shipmas-best-' + level, best[level])
    if (tutorial) sessionStorage.setItem('shipmas-tutorial-complete', '1')
  } catch {}
  $('next').hidden = !tutorial
  $('resume').hidden = false
  $('again').className = tutorial ? 'secondary' : 'primary'
  setText('completed', tutorial ? 'Level 1 · Tutorial complete' : 'Level 2 · Full shift complete')
  setText('result', tutorial ? ['Practice complete!', 'Shipmas saved!', 'Two sleighs away!', 'All three away!'][score]
    : score ? 'Shipmas saved!' : 'The sleigh flew off!')
  setText('tally', score + (score === 1 ? ' bell' : ' bells') + '  ·  Best ' + best[level])
  setText('tip', tutorial ? 'Next up, two arches, four toys and a 2 min 21 sec shift.' :
    score ? 'Try another shift with fresh orders.' : 'Stand by the sleigh to read its order.')
  setText('again', tutorial ? 'Replay tutorial' : 'Play again')
  round = null
  screen('finish')
  $(tutorial ? 'next' : 'again').focus({ preventScroll:true })
}

function tick() {
  const frame = rhythm.frame()
  const { view, events } = round.frame(frame)
  if (frame.phase === 'finish') return finish(view.score)

  const { remaining } = frame
  setText('phase', phases[frame.phase])
  setText('remaining', remaining ? remaining + (remaining === 1 ? ' beat' : ' beats') : '')
  const cue = frame.phase === 'warning' ? 'THE SLEIGHS ARE COMING' : frame.count
  $('count').hidden = !cue
  setText('count', cue || '')
  $('lights').style.setProperty('--pulse', Math.max(frame.lead, frame.pulse))
  $('lights').style.setProperty('--travel', frame.travel)
  $('game').classList.toggle('open', frame.open)
  const now = performance.now()
  if ((frame.open || now >= flashUntil) && $('lights').dataset.flash) {
    delete $('lights').dataset.flash
    $('lights').querySelector('b').textContent = '✦'
  }
  if (!remaining || now >= until) {
    $('feedback').classList.remove('miss')
    setText('feedback', !remaining ? 'Wait for the downbeat' :
      view.score && !view.sleigh && !view.incomingSleigh ? 'Enjoy the finale!' : 'Tap when the ring turns gold')
  }
  if (lastView !== view) update(view)
  lastView = view
  draw(view, frame, events)
  animation = requestAnimationFrame(tick)
}

async function start(length) {
  const current = ++run
  level = length
  const fixed = params.get('seed')
  const seed = /^\d{1,10}$/.test(fixed) && Number(fixed) <= 0xffffffff
    ? Number(fixed) : level === 'short' ? 1 : crypto.getRandomValues(new Uint32Array(1))[0]
  const game = createRound(seed, level === 'full' ? full : undefined)
  $('game').dataset.level = level
  screen('game')
  rhythm.stop()
  lastView = null
  until = flashUntil = 0
  delete $('lights').dataset.flash
  $('lights').querySelector('b').textContent = '✦'
  $('feedback').classList.remove('miss')
  setText('phase', 'Tuning up…')
  setText('remaining', '')
  setText('feedback', 'Get ready for three bells')
  $('game').classList.remove('open')
  $('count').hidden = true
  draw = createBoard($('floor'), $('sprites'), $('stations'), $('poses'),
    level === 'full' ? { board:full.BOARD, extras:$('extras') } : undefined)
  const frame = rhythm.frame()
  const { view } = game.frame(frame)
  update(view)
  draw(view, frame)
  await rhythm.start(level)
  if (current !== run) return
  round = game
  tick()
}

$('start').onclick = () => start('short')
$('again').onclick = () => start(level)
$('next').onclick = $('resume').onclick = () => start('full')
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
Promise.all([$('sprites').decode(), $('stations').decode(), $('poses').decode(), $('extras').decode()]).then(() => {
  setText('start', '▶  Play tutorial')
  $('start').disabled = false
}).catch(() => { setText('start', 'Reload to try again') })
