import { spectator } from './watch.mjs'
import { canJoin } from './entrance.mjs'
import { tips } from './tips.mjs'
import { liveLobby } from './live.mjs'
import { soloLobby } from './solo.mjs'
import { createRehearsal } from './rehearsal.mjs'
import { lodge } from './lodge.mjs'
import { music } from './music.mjs'
import { wardrobe } from './progress.mjs'

const $ = id => document.getElementById(id)
const params = new URLSearchParams(location.search)
const live = params.get('live') === '1'
const rehearsal = !live && (params.has('rehearsal') || params.get('full') === '1' || params.get('crowd') === '1' || params.get('demo') === '1')
const solo = !live && !rehearsal
const player = wardrobe({ live, solo })
const band = music($('sound'))
const panel = $('panel')
const looks = [...document.querySelectorAll('[data-look]')]
const labels = ['Evergreen', 'Sugar Plum', 'Snow Queen']
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let start = performance.now(), hintUntil = 0, lastMix = -Infinity
let prompts = []
let scene, last, lastUpdate, lastReward, current, paused = false
const watch = live ? spectator(window, $, () => scene?.stop()) : null
const onPause = playing => {
  paused = playing
  if (playing) last = 'admitted'
  band.pause(playing)
  panel.close()
  scene?.reset()
  lastUpdate = null
}
let room = live ? liveLobby(window, onPause)
  : solo ? soloLobby(window, onPause)
  : createRehearsal({ demo: params.get('demo') === '1', full: params.get('full') === '1' || params.get('crowd') === '1', crowd: params.get('crowd') === '1' })
if (live) {
  $('settings').setAttribute('aria-label', 'About the lodge')
  $('mode').textContent = 'Connecting…'
} else if (solo) {
  $('settings').setAttribute('aria-label', 'About Elf Lodge')
  $('mode').textContent = 'Solo Workshop'
  $('noticeBanner').hidden = false
  $('openNotice').onclick = () => interact('sign')
  $('dismissNotice').onclick = () => { $('noticeBanner').hidden = true }
  $('readSignBtn').onclick = () => interact('sign')
  $('closeSign').onclick = () => panel.close()
  $('shiftShort').onclick = () => { panel.close(); room.launch({ level: 'short' }) }
  $('shiftFull').onclick = () => { panel.close(); room.launch({ level: 'full' }) }
  $('shiftPractice').onclick = () => { panel.close(); room.launch({ practice: true }) }
  $('shiftWatch').onclick = () => { panel.close(); room.launch({ watch: true }) }
}
const now = () => performance.now() - start
const plural = count => count === 1 ? 'bell' : 'bells'

function hint(message) {
  const toast = $('hint')
  toast.textContent = message
  if (!reduced.matches) toast.animate([{ opacity: .3, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], 200)
  hintUntil = now() + 5200
}

function openPanel(id, title) {
  for (const section of panel.querySelectorAll('section')) section.hidden = section.id !== id
  $('details').hidden = id !== 'controls' && id !== 'welcome'
  panel.classList.toggle('wood', id === 'signNote')
  $('heading').textContent = title
  lastUpdate = null
  update()
  if (!panel.open) panel.showModal()
}

function interact(spot) {
  if (spot === 'tree') {
    const unlocked = player.unlocked(1)
    player.ring()
    hint(unlocked ? 'Ding dong, merrily on high!' : 'You rang the bell! Sugar Plum unlocked.')
    band.jingle(79, 83, 86, 91)
  }
  if (spot === 'presents') {
    hint('All aboard the Tinsel Express!')
    band.jingle(72, 76, 79, 76, 84)
  }
  if (spot === 'sign') {
    band.jingle(74, 79, 83)
    openPanel('signNote', 'Thank you for Codex Shipmas!')
  }
  if (spot === 'door' && !panel.open && !paused) {
    if (solo) {
      scene?.stop()
      openPanel('shifts', 'Toy Workshop')
      return
    }
    const view = room.view(now())
    if (canJoin(view)) change('join')
    else if (view.state === 'queued' && !view.pending) hint('Already in line · Explore while you wait!')
  }
  if (spot === 'shop') {
    for (const [i, button] of looks.entries()) {
      const current = i === player.outfit
      button.disabled = !player.unlocked(i)
      button.setAttribute('aria-pressed', String(current))
      button.querySelector('small').textContent = current ? '✓ Wearing' : !button.disabled ?
        'Wear' : i === 1 ? 'Ring the bell' : 'Finish a shift'
    }
    openPanel('wardrobe', 'Mrs Claus')
  }
}

for (const [i, button] of looks.entries()) {
  button.onclick = () => {
    player.wear(i)
    if (solo) room.outfit(i)
    scene.faceFront()
    panel.close()
    hint(labels[i] + ' suits you!')
    band.jingle(76, 79, 83)
  }
}

function change(action) {
  if (solo) {
    if (action === 'short' || action === 'full') room.launch({ level: action })
    else if (action === 'practice') room.launch({ practice: true })
    else if (action === 'shifts') openPanel('shifts', 'Toy Workshop')
    return
  }
  if (action === 'leave') scene.stop()
  if (live && action === 'join') hint('Joining the queue…')
  if (live && action === 'leave') hint('Leaving the queue…')
  panel.close()
  const ms = now()
  if (!live && action === 'skip') {
    const view = room.view(ms)
    start -= (view.state === 'admitted' ? view.endsAt : view.turnAt ?? view.nextStart) - ms
  } else {
    room.act(action, ms)
  }
  update()
}

$('details').onclick = () => openPanel('ledger', 'Warehouse')
$('settings').onclick = () => {
  if (!scene) return
  if (solo) openPanel('soloWelcome', 'Elf Lodge')
  else openPanel(live ? 'welcome' : 'controls', live ? 'Elf Lodge' : 'Rehearsal')
}
$('full').onclick = () => switchRoom(false)
$('crowd').onclick = () => switchRoom(true)
function switchRoom(crowd) {
  const view = room.view(now())
  if (live || view.state !== 'idle' && view.state !== 'returned') return
  panel.close()
  room = createRehearsal({ demo: view.demo, full: crowd || !view.full, crowd })
  start = performance.now()
  last = lastUpdate = lastReward = null
  scene.reset()
  hint(crowd ? '76 in the square · 24 packing' : view.full ? 'Two elves per shift' : 'Three rooms, eight elves each')
  update()
}
$('priority').onclick = () => { room.act('demo', now()); update() }
$('advance').onclick = () => change('skip')
$('disconnect').onclick = () => change('disconnect')
$('queue').onclick = () => change($('queue').dataset.action)
$('altShift').onclick = () => change($('altShift').dataset.action)
$('join').onclick = () => change($('join').dataset.action)

function transition(view) {
  const { state, result } = view
  prompts = tips(view, matchMedia('(pointer: coarse)').matches)
  if (last === 'connecting' || !last) hintUntil = 0
  if (state === 'admitted' || state === 'disconnected') {
    panel.close()
    scene.reset()
    $('picture').className = state === 'admitted' ? 'sleigh' : 'parcel'
    $('title').textContent = state === 'admitted' ? 'Shift ' + view.round : 'Disconnected'
    $('crew').textContent = state === 'admitted' ? view.roster.join(' · ') : live ? 'Waiting for the warehouse connection.' : 'Your place has been released.'
    $('practice').hidden = state !== 'admitted'
    if (state === 'admitted') band.jingle(67, 74, 79)
  }
  const earned = state === 'returned' && result.round !== lastReward
  if (earned) {
    lastReward = result.round
    panel.close()
    const unlock = !player.unlocked(2)
    if (solo) player.reload()
    const credited = player.award(result)
    if (credited || solo) {
      const reward = result.bells ? '+' + result.bells + ' ' + plural(result.bells) : 'Shift complete'
      hint(reward + (unlock ? ' · Snow Queen unlocked!' : solo ? ' earned!' : ' for the team!'))
      band.jingle(74, 78, 81, 86, 91)
      scene.celebrate()
    }
  }
  if (state === 'queued') {
    band.jingle(74, 79)
    hint(live ? 'Tap anytime. One action per beat.' : 'Practice only · No packing in this demo')
  }
  if (!earned && (state === 'idle' || state === 'returned') && last === 'queued') hint('You’re out of the queue.')
  if (state === 'idle' && last === 'disconnected') hint('Welcome back! Join when you’re ready.')
  last = state
}

function duration(ms) {
  const n = Math.max(0, Math.ceil(ms / 1000))
  return n < 60 ? n + 's' : Math.floor(n / 60) + 'm ' + n % 60 + 's'
}

function update() {
  const ms = now()
  const view = room.view(ms)
  current = view
  const { state, demo, rooms, nextStart, result, pending } = view
  const playing = state === 'admitted', away = state === 'disconnected', queued = state === 'queued'
  const connecting = state === 'connecting'
  if (state !== last) transition(view)
  if (solo) {
    const stamp = ['solo', state, result?.round, result?.bells, view.revision, view.unlocked, view.best?.short, view.best?.full, player.bells].join('-')
    if (stamp === lastUpdate) return
    lastUpdate = stamp
    scene.sync(view)
    $('doorTitle').textContent = 'Workshop'
    $('door').setAttribute('aria-label', 'Open the workshop to start a solo shift')
    $('inside').textContent = 'Play solo'
    $('mode').textContent = 'Solo Workshop'
    $('curtain').hidden = true
    $('floor').hidden = false
    $('roundPlan').hidden = true
    $('place').hidden = true
    $('total').textContent = player.bells
    $('total').setAttribute('aria-label', player.bells + ' ' + plural(player.bells) + ' earned')
    const { best = { short: 0, full: 0 }, unlocked } = view
    $('status').textContent = result
      ? (result.bells ? 'Welcome back! +' + result.bells + ' ' + plural(result.bells) : 'Welcome back!')
      : 'Ready to pack'
    $('clock').textContent = best.short || best.full
      ? 'Best: Tutorial ' + best.short + ' · Level 2 ' + best.full
      : 'Tutorial 24s · Level 2 · 2m 21s'
    const primary = $('queue')
    primary.disabled = false
    primary.classList.remove('leave')
    primary.dataset.action = unlocked ? 'full' : 'short'
    primary.textContent = unlocked ? '▶ Level 2' : '▶ Play tutorial'
    const alt = $('altShift')
    alt.hidden = false
    alt.dataset.action = unlocked ? 'short' : 'practice'
    alt.textContent = unlocked ? 'Tutorial' : 'Practice'
    if (!$('shifts').hidden) {
      $('shiftShortMeta').textContent = '24s · 5×6 workshop' + (best.short ? ' · Best ' + best.short : '')
      $('shiftFullMeta').textContent = '2m 21s · 7×9 · 4 toys' + (best.full ? ' · Best ' + best.full : '')
    }
    return
  }
  const seconds = at => duration(at - ms)
  const total = live ? view.total : view.queue.length
  const active = live ? view.active : rooms.reduce((n, r) => n + r.roster.length, 0)
  const stamp = [state, view.round, view.position, view.revision, demo, pending, total, seconds(nextStart)].join('-')
  if (stamp === lastUpdate) return
  lastUpdate = stamp
  scene.sync(view)
  const seats = live ? 24 : view.capacity * rooms.length
  $('doorTitle').textContent = queued ? 'In line ✓' : 'Join at door'
  $('door').setAttribute('aria-label', queued ? 'Walk to the warehouse door, already queued' : 'Join the queue at the warehouse door')
  $('inside').textContent = active == null ? '…' : active + '/' + seats + ' inside'
  $('mode').textContent = demo ? 'Demo priority' : view.crowd ? '100 elf rehearsal' : !live ? 'Local rehearsal' :
    connecting ? 'Connecting…' : away ? 'Offline' : view.online + ' online'
  $('curtain').hidden = !(playing || away)
  $('floor').hidden = playing || away
  $('total').textContent = player.bells
  $('total').setAttribute('aria-label', player.bells + ' ' + plural(player.bells) + ' earned')
  const position = 'You’re #' + view.position + ' in line'
  const line = total + (total === 1 ? ' elf' : ' elves') + ' in line'
  const when = at => at > ms ? 'in ' + seconds(at) : 'soon'
  const eta = when(view.turnAt)
  const waiting = live && total < 2
  const startText = waiting ? queued ? 'Waiting for one more elf' : 'Auto-starts with 2+ elves' :
    queued ? 'Your turn ' + eta + (view.turnAt !== nextStart ? ' · Next ' + when(nextStart) : '') :
    (live ? 'Next shift ' : 'Simulated shift ') + when(nextStart)
  const outcome = live && result ? result.bells + ' team ' + plural(result.bells) : 'Welcome back!'
  $('status').textContent = playing ? 'Packing gifts…' : connecting ? 'Finding the warehouse…' :
    away ? 'Offline' : queued ? position : result ? outcome : line
  $('clock').textContent = playing ? 'Back in ' + seconds(view.endsAt) : connecting || away ? '' : startText
  for (const button of [$('queue'), $('join')]) {
    button.disabled = Boolean(pending)
    button.classList.toggle('leave', queued)
    button.dataset.action = playing ? 'skip' : away ? 'reconnect' : queued ? 'leave' : 'join'
    button.textContent = pending === 'join' ? 'Joining…' : pending === 'leave' ? 'Leaving…' :
      connecting ? 'Connecting…' : playing ? 'Skip to result' : away ? 'Reconnect' :
      queued ? 'Leave queue' : !live ? 'Join simulated queue' : result ? 'Queue again' : 'Join queue'
  }

  $('place').hidden = !queued
  $('place').textContent = queued ? position + ' · ' + (waiting ? 'Waiting for a partner' : view.turnAt > ms ? seconds(view.turnAt) : 'Starting soon') : ''
  if (live) {
    $('roundPlan').hidden = connecting || away
    const crowd = (active ?? 0) + ' packing · ' + (total ?? 0) + ' in line'
    $('population').textContent = crowd
    $('workers').textContent = crowd
    $('line-title').textContent = queued ? position : 'One round · About 3 min'
    $('line').textContent = queued ? startText :
      'Your crew plays a 24s tutorial, then a 2m 21s full shift. Both levels count toward one score.'
    return
  }
  if (!$('controls').hidden) {
    $('crowd').hidden = view.crowd
    $('crowd').disabled = queued || playing || away
    $('full').disabled = queued || playing || away
    $('full').textContent = view.full ? 'Simulate 1 room of 2' : 'Simulate 3 rooms of 8'
    $('priority').setAttribute('aria-pressed', String(demo))
    $('priority').textContent = 'Demo priority · ' + (demo ? 'On' : 'Off')
    $('explain').textContent = demo ? 'You get first place when you queue.' : 'The first elf in line goes first.'
    $('advance').textContent = playing ? 'Skip to result' : queued ? 'Skip to my shift' : 'Start next shift now'
    $('disconnect').hidden = away
  }
  if (!$('ledger').hidden) {
    $('workers').replaceChildren()
    for (const shift of rooms) {
      const title = document.createElement('h3')
      title.textContent = 'Room ' + (shift.room + 1) + ' · ' + seconds(shift.endsAt) + ' left'
      const crew = document.createElement('p')
      crew.textContent = shift.roster.join(' · ')
      $('workers').append(title, crew)
    }
    $('line').textContent = view.queue.slice(0, 8).join(' · ') + (total > 8 ? ' · +' + (total - 8) : '') || 'Nobody yet'
  }
}

function frame(time) {
  if (paused) return requestAnimationFrame(frame)
  update()
  const busy = $('floor').hidden || watch?.active
  if (time - lastMix > 65) {
    band.mix(scene.me.x, scene.me.y, busy)
    lastMix = time
  }
  if (!busy) {
    if (prompts.length && now() >= hintUntil && !panel.open && $('closeMap').hidden) {
      hint(prompts.shift())
    }
    scene.draw(time, player.outfit, band.mouth(), reduced.matches, room, current)
  }
  requestAnimationFrame(frame)
}

try {
  scene = await lodge($('floor'), interact, band.jingle, { solo })
  if (solo) room.ready(player.outfit)
  start = performance.now()
  requestAnimationFrame(frame)
} catch (error) {
  console.error(error)
  $('hint').textContent = 'Couldn’t load the elves.'
  $('queue').textContent = 'Reload'
  $('queue').disabled = false
  $('queue').onclick = () => location.reload()
}
