import { createRhythm } from './rhythm/index.mjs'
import { soloTiming } from './rhythm/timeline.mjs'
import { createBoard } from './board.mjs'
import { createRound, createExample } from './round.mjs'
import { createPractice } from './practice.mjs'
import { controls, describe, mission, paperName } from './guidance.mjs'
import * as full from '../shared/full.mjs'

const $ = id => document.getElementById(id)
const keys = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ArrowUp: 'up',
  a: 'left', d: 'right', s: 'down', w: 'up', ' ': 'use', f: 'throw', u: 'unwrap',
}
const misses = { early: 'Early · wait for gold', late: 'Late · try the next beat', used: 'One tap per beat' }
const phases = { ready: 'Get ready', stocking: 'Stocking', warning: 'Hold tight', countIn: 'Get ready', shipping: 'Shipping' }
const limits = {
  short: { stocking: 16, shipping: 48 },
  full: { stocking: 96, shipping: 320 },
}

function readStore(key) {
  try {
    const local = localStorage.getItem(key)
    if (local !== null) return local
    return sessionStorage.getItem(key)
  } catch { return null }
}

function writeStore(key, value) {
  try { localStorage.setItem(key, String(value)) } catch {}
}

function setText(id, value) {
  const el = $(id)
  if (el && el.textContent !== String(value)) el.textContent = value
}

export function bootSolo({ onFinish, onBack, onScreen, onReady, onMute, costumes, getOutfit, startLabel = '▶  Play tutorial' } = {}) {
  const params = new URLSearchParams(location.search)
  const best = {
    short: Number(readStore('shipmas-best-short')) || 0,
    full: Number(readStore('shipmas-best-full')) || 0,
  }
  const prefs = {
    delay: Math.max(-150, Math.min(150, Number(readStore('shipmas-delay-ms')) || 0)),
    click: readStore('shipmas-click') === '1',
    assist: readStore('shipmas-assist') === '1',
  }
  let tutorialComplete = Boolean(readStore('shipmas-tutorial-complete')) || best.short > 0

  const rhythm = createRhythm({ ...soloTiming, landmarks: true, delayMs: prefs.delay })
  rhythm.setClick(prefs.click)
  rhythm.prepare()

  let round, draw, animation, lastView, lastPhase, muted = false, run = 0, level = 'short'
  let until = 0, flashUntil = 0
  let watching = false, litButton, practice, ticket, buffered = null
  const actionButtons = new Map([...document.querySelectorAll('[data-action]')].map(b => [b.dataset.action, b]))

  function syncResume() {
    const btn = $('resume')
    if (btn) btn.hidden = !(tutorialComplete || params.get('level') === '2')
  }
  syncResume()

  function screen(id) {
    for (const page of document.querySelectorAll('main')) page.hidden = page.id !== id
    document.body.classList.toggle('playing', id === 'game')
    const soundBtn = $('sound')
    if (soundBtn) {
      soundBtn.hidden = id === 'lounge'
      if (id === 'game') $('soundSlot').append(soundBtn)
      else document.body.prepend(soundBtn)
    }
    const prefsBtn = $('settingsBtn')
    if (prefsBtn) prefsBtn.hidden = id !== 'home'
    onScreen?.(id)
  }

  function setBuffered(next) {
    buffered = next
    for (const [key, button] of actionButtons) {
      button.toggleAttribute('data-buffered', Boolean(next && key === next.action))
    }
  }

  function actionLabel(action) {
    if (action === 'use') return $('verb')?.textContent || 'Use'
    if (action === 'throw') return 'Throw'
    if (action === 'unwrap') return 'Unwrap'
    return actionButtons.get(action)?.getAttribute('aria-label') || action
  }

  function applyHit(beat, action) {
    const reply = round.act(beat, action)
    if (!reply) return
    const failed = reply.type === 'reject' || reply.type === 'blocked'
    if (reply.type === 'deliver') rhythm.bell()
    setText('feedback', reply.text)
    $('lights').dataset.flash = 'hit'
    $('lights').querySelector('b').textContent = '✓'
    $('feedback').classList.toggle('miss', failed)
    until = performance.now() + (failed || reply.type === 'deliver' ? 900 : 410)
    flashUntil = performance.now() + 115
  }

  function tap(action, stamp) {
    if (practice) {
      if (!practice.act(action)) {
        setText('feedback', 'Try the highlighted button')
        until = performance.now() + 720
      }
      return
    }
    if ($('game').hidden || !round || watching) return
    const hit = rhythm.judge(stamp)
    if (hit.reason === 'frozen') return
    if (hit.accepted) {
      setBuffered(null)
      applyHit(hit.beat, action)
      return
    }
    if (prefs.assist && (lastPhase === 'stocking' || lastPhase === 'shipping')) {
      const nextBeat = hit.reason === 'early' ? hit.beat : hit.beat + 1
      const end = limits[level][lastPhase]
      if (nextBeat >= 0 && nextBeat < end) {
        setBuffered({ beat: nextBeat, action, phase: lastPhase })
        setText('feedback', 'Next beat · ' + actionLabel(action))
        $('feedback').classList.remove('miss')
        until = performance.now() + 500
        return
      }
    }
    setText('feedback', misses[hit.reason])
    $('lights').dataset.flash = 'miss'
    $('lights').querySelector('b').textContent = '✕'
    $('feedback').classList.add('miss')
    until = performance.now() + 325
    flashUntil = performance.now() + 115
  }

  function update(view, phase = view.phase) {
    const { elf, sleigh, score } = view
    if (!sleigh || sleigh.order) ticket = sleigh?.order
    const order = ticket
    const layout = level === 'full' ? full : undefined
    const hint = controls(view, layout)
    setText('score', score)
    $('score').setAttribute('aria-label', score === 1 ? '1 bell' : score + ' bells')
    setText('hint', order || practice ? '' : mission(view, layout, phase))
    $('game').classList.toggle('frozen', !practice && phase !== 'stocking' && phase !== 'shipping')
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
    rhythm.setGifts(elf, view.gifts, view.sleigh)
  }

  function finish(score) {
    setBuffered(null)
    rhythm.stop()
    if (watching) {
      $('next').hidden = true
      $('again').className = 'primary'
      setText('completed', 'Example')
      round = null
      setText('result', 'Your turn!')
      setText('tally', 'London and Oslo · 2 bells')
      setText('tip', 'Try the same run. Take the bear, go up twice, turn left and wrap.')
      setText('again', 'Try this run')
      screen('finish')
      $('again').focus({ preventScroll: true })
      return
    }
    const tutorial = level === 'short'
    const isNewBest = score > best[level]
    best[level] = Math.max(best[level], score)
    writeStore('shipmas-best-' + level, best[level])
    if (tutorial) {
      tutorialComplete = true
      writeStore('shipmas-tutorial-complete', '1')
    }
    syncResume()
    $('next').hidden = !tutorial
    $('again').className = tutorial ? 'secondary' : 'primary'
    setText('completed', tutorial ? 'Level 1 · Tutorial complete' : 'Level 2 · Full shift complete')
    setText('result', tutorial ? ['Practice complete!', 'Shipmas saved!', 'Two sleighs away!', 'All three away!'][score]
      : score ? 'Shipmas saved!' : 'The sleigh flew off!')
    setText('tally', score + (score === 1 ? ' bell' : ' bells') + '  ·  ' + (isNewBest && score ? 'New best!' : 'Best ' + best[level]))
    setText('tip', tutorial ? 'Next up, two arches, four toys and a 2 min 21 sec shift.' :
      score ? 'Try another shift with fresh orders.' : 'Stand by the sleigh to read its order.')
    setText('again', tutorial ? 'Replay tutorial' : 'Play again')
    round = null
    onFinish?.({ level, score, best: best[level], tutorial })
    screen('finish')
    $(tutorial ? 'next' : 'again').focus({ preventScroll: true })
  }

  function tick() {
    const frame = rhythm.frame()
    if (buffered) {
      if (frame.phase !== buffered.phase || frame.beat > buffered.beat) {
        setBuffered(null)
      } else if (frame.beat === buffered.beat) {
        const queued = buffered
        setBuffered(null)
        const hit = rhythm.judge(performance.now())
        if (hit.accepted) applyHit(hit.beat, queued.action)
      }
    }
    const { view, events, gesture } = round.frame(frame)
    if (frame.phase === 'finish') return finish(view.score)
    if (gesture) {
      if (events.some(e => e.type === 'deliver')) rhythm.bell()
      litButton?.classList.remove('showTap')
      litButton = document.querySelector('[data-action="' + gesture.action + '"]')
      litButton.classList.add('showTap')
      setText('feedback', gesture.text)
      until = performance.now() + 560
    }

    const { remaining } = frame
    setText('phase', watching ? 'Demo' : phases[frame.phase])
    setText('remaining', remaining ? remaining + (remaining === 1 ? ' beat' : ' beats') : '')
    const cue = frame.phase === 'warning' ? 'THE SLEIGHS ARE COMING' : frame.count
    $('count').hidden = !cue
    setText('count', cue || '')
    $('lights').style.setProperty('--pulse', Math.max(frame.lead, frame.pulse))
    $('lights').style.setProperty('--travel', frame.travel)
    $('game').classList.toggle('open', frame.open && !watching)
    const now = performance.now()
    if ((frame.open || now >= flashUntil) && $('lights').dataset.flash) {
      delete $('lights').dataset.flash
      $('lights').querySelector('b').textContent = '✦'
    }
    if (!remaining || now >= until) {
      litButton?.classList.remove('showTap')
      litButton = null
      $('feedback').classList.remove('miss')
      setText('feedback', watching ? 'Watch the highlighted buttons' : !remaining ? 'Wait for the downbeat' :
        view.score && !view.sleigh && !view.incomingSleigh ? 'Enjoy the finale!' :
        level === 'short' && frame.phase === 'stocking' && view.throwZone.length ? 'Throw lands in a dotted circle' :
        prefs.assist ? 'Tap on gold or queue the next beat' : 'Tap when the ring turns gold')
    }
    if (lastView !== view || lastPhase !== frame.phase) update(view, frame.phase)
    lastView = view
    lastPhase = frame.phase
    draw(view, frame, events, { unseen: Boolean(view.sleigh && !ticket) })
    animation = requestAnimationFrame(tick)
  }

  function setup(demo, learning, length = 'short') {
    level = length
    $('game').dataset.level = level
    cancelAnimationFrame(animation)
    rhythm.stop()
    setBuffered(null)
    round = null
    ticket = null
    practice = learning ? createPractice() : null
    watching = demo
    litButton?.classList.remove('showTap')
    litButton = null
    for (const button of actionButtons.values()) button.disabled = demo
    screen('game')
    $('game').classList.toggle('learning', learning)
    $('live').hidden = !learning
    $('live').classList.remove('ready')
    lastView = null
    lastPhase = null
    until = flashUntil = 0
    delete $('lights').dataset.flash
    $('lights').querySelector('b').textContent = '✦'
    $('feedback').classList.remove('miss')
    setText('phase', 'Tuning up…')
    setText('remaining', '')
    setText('feedback', 'Listen for three knocks')
    $('game').classList.remove('open')
    $('count').hidden = true
    draw = createBoard($('floor'), $('sprites'), $('stations'), $('poses'), {
      board: level === 'full' ? full.BOARD : undefined,
      extras: level === 'full' ? $('extras') : undefined,
      costumes,
      getOutfit,
    })
  }

  function teach() {
    const { view, events, action, hint, feedback, step, total } = practice.frame()
    if (lastView !== view) {
      update(view)
      lastView = view
      litButton?.classList.remove('showTap')
      litButton = action ? document.querySelector('[data-action="' + action + '"]') : null
      litButton?.classList.add('showTap')
      $('live').classList.toggle('ready', !action)
      setText('remaining', action ? step + ' / ' + total : '✓')
      setText('hint', view.sleigh?.order ? '' : hint)
      until = 0
    }
    if (performance.now() >= until) setText('feedback', feedback)
    draw(view, { ms: performance.now(), phase: 'practice', period: 500, pulse: 0, progress: 0, lead: 0 }, events, { unseen: Boolean(view.sleigh && !ticket) })
    animation = requestAnimationFrame(teach)
  }

  async function start(length = 'short', demo = false, repeatExample = false) {
    const current = ++run
    setup(demo, false, length)
    const fixed = repeatExample ? '1' : params.get('seed')
    const seed = /^\d{1,10}$/.test(fixed) && Number(fixed) <= 0xffffffff
      ? Number(fixed) : level === 'short' ? 1 : crypto.getRandomValues(new Uint32Array(1))[0]
    const game = demo ? createExample() : createRound(seed, level === 'full' ? full : undefined)
    const frame = rhythm.frame()
    const { view } = game.frame(frame)
    update(view, frame.phase)
    draw(view, frame, [], { unseen: false })
    await rhythm.start(level)
    if (current !== run) return
    round = game
    tick()
  }

  function startPractice() {
    run++
    setup(false, true)
    setText('phase', 'Practice')
    teach()
  }

  function stop() {
    run++
    setBuffered(null)
    practice = null
    round = null
    cancelAnimationFrame(animation)
    rhythm.stop()
  }

  function goBack() {
    stop()
    if (onBack?.()) return
    screen('home')
    $('start')?.focus({ preventScroll: true })
  }

  if ($('start')) $('start').onclick = () => start()
  if ($('practice')) $('practice').onclick = startPractice
  if ($('live')) $('live').onclick = () => start('short', false, true)
  if ($('watch')) $('watch').onclick = () => start('short', true)
  if ($('again')) $('again').onclick = () => start(level, false, watching)
  if ($('next')) $('next').onclick = () => start('full')
  if ($('resume')) $('resume').onclick = () => start('full')
  if ($('quit')) $('quit').onclick = goBack
  if ($('back')) $('back').onclick = goBack
  if ($('help')) {
    $('help').onclick = () => {
      $('guide').showModal()
      $('guide').scrollTop = 0
    }
  }
  if ($('sound')) {
    $('sound').onclick = () => {
      muted = !muted
      rhythm.setMuted(muted)
      $('sound').setAttribute('aria-pressed', String(!muted))
      onMute?.(muted)
    }
  }

  // Optional settings dialog (audio sync offset, beat click, input assist).
  const prefsDialog = $('prefs')
  if ($('settingsBtn') && prefsDialog) {
    const delayInput = $('prefDelay')
    const delayOut = $('prefDelayValue')
    const clickInput = $('prefClick')
    const assistInput = $('prefAssist')
    const formatDelay = v => (v > 0 ? '+' : '') + v + ' ms'
    const syncPrefs = () => {
      if (delayInput) delayInput.value = String(prefs.delay)
      if (delayOut) delayOut.textContent = formatDelay(prefs.delay)
      if (clickInput) clickInput.checked = prefs.click
      if (assistInput) assistInput.checked = prefs.assist
    }
    syncPrefs()
    $('settingsBtn').onclick = () => { syncPrefs(); prefsDialog.showModal() }
    delayInput?.addEventListener('input', () => {
      prefs.delay = Number(delayInput.value) || 0
      rhythm.setDelay(prefs.delay)
      writeStore('shipmas-delay-ms', prefs.delay)
      if (delayOut) delayOut.textContent = formatDelay(prefs.delay)
    })
    clickInput?.addEventListener('change', () => {
      prefs.click = clickInput.checked
      rhythm.setClick(prefs.click)
      writeStore('shipmas-click', prefs.click ? '1' : '0')
    })
    assistInput?.addEventListener('change', () => {
      prefs.assist = assistInput.checked
      writeStore('shipmas-assist', prefs.assist ? '1' : '0')
    })
  }

  for (const button of actionButtons.values()) {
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
    if (!action || $('game').hidden || event.ctrlKey || event.metaKey || event.altKey ||
        document.querySelector('dialog[open]')) return
    if (event.key === ' ' && event.target.matches('button:focus-visible')) return
    event.preventDefault()
    if (!event.repeat) tap(action, event.timeStamp)
  })

  Promise.all([$('sprites').decode(), $('stations').decode(), $('poses').decode(), $('extras').decode()]).then(() => {
    if ($('start')) setText('start', startLabel)
    for (const id of ['start', 'practice', 'watch', 'resume']) {
      if ($(id)) $(id).disabled = false
    }
    onReady?.()
  }).catch(() => {
    if ($('start')) {
      setText('start', 'Reload to try again')
      $('start').onclick = () => location.reload()
      $('start').disabled = false
    }
  })

  return {
    start,
    startPractice,
    startWatch: () => start('short', true),
    stop,
    showScreen: screen,
    unlockAudio: () => rhythm.unlock(),
    getBest: () => ({ ...best }),
    isUnlocked: () => tutorialComplete,
    isMuted: () => muted,
  }
}
