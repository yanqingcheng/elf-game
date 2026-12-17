import { createRehearsal } from './rehearsal.mjs'
import { lodge } from './lodge.mjs'
import { music } from './music.mjs'
import { wardrobe } from './progress.mjs'

const $ = id => document.getElementById(id)
const params = new URLSearchParams(location.search)
let room = createRehearsal({ demo: params.get('demo') === '1', full: params.get('full') === '1' })
const player = wardrobe()
const band = music($('sound'))
const panel = $('panel')
const looks = [...document.querySelectorAll('[data-look]')]
const labels = ['Evergreen', 'Sugar Plum', 'Snow Queen']
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let start = performance.now(), hintUntil = 0, lastMix = -Infinity
let scene, last, lastUpdate
const now = () => performance.now() - start
const plural = count => count === 1 ? 'bell' : 'bells'

function hint(message) {
  $('hint').textContent = message
  hintUntil = now() + 5200
}

function openPanel(id, title) {
  for (const section of panel.querySelectorAll('section')) section.hidden = section.id !== id
  $('heading').textContent = title
  lastUpdate = null
  update()
  panel.showModal()
}

function interact(spot) {
  if (spot === 'tree') {
    const unlocked = player.unlocked(1)
    player.ring()
    hint(unlocked ? 'Ding dong, merrily on high!' : 'Sugar Plum unlocked at the wardrobe!')
    band.jingle(79, 83, 86, 91)
  }
  if (spot === 'presents') {
    hint('All aboard the Tinsel Express!')
    band.jingle(72, 76, 79, 76, 84)
  }
  if (spot === 'door') openPanel('ledger', 'Warehouse')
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
    scene.faceFront()
    panel.close()
    hint(labels[i] + ' suits you!')
    band.jingle(76, 79, 83)
  }
}

function change(action) {
  panel.close()
  const ms = now()
  if (action === 'skip') {
    const view = room.view(ms)
    start -= (view.state === 'admitted' ? view.endsAt : view.nextStart) - ms
  } else {
    room.act(action, ms)
  }
  update()
}

$('settings').onclick = () => openPanel('controls', 'Rehearsal')
$('full').onclick = () => {
  const view = room.view(now())
  if (view.state !== 'idle' && view.state !== 'returned') return
  panel.close()
  room = createRehearsal({ demo: view.demo, full: !view.full })
  start = performance.now()
  last = lastUpdate = null
  scene.reset()
  hint(view.full ? 'Two elves per shift' : 'Three rooms, eight elves each')
  update()
}
$('priority').onclick = () => { room.act('demo', now()); update() }
$('advance').onclick = () => change('skip')
$('disconnect').onclick = () => change('disconnect')
$('queue').onclick = () => change($('queue').dataset.action)
$('join').onclick = () => change($('join').dataset.action)
window.addEventListener('keydown', event => {
  if (!scene || panel.open || $('floor').hidden || !event.key.startsWith('Arrow')) return
  event.preventDefault()
  scene.step(event.key)
})

function transition(view) {
  const { state, result } = view
  if (state === 'admitted' || state === 'disconnected') {
    panel.close()
    scene.reset()
    $('picture').className = state === 'admitted' ? 'sleigh' : 'parcel'
    $('title').textContent = state === 'admitted' ? 'Shift ' + view.round : 'Disconnected'
    $('crew').textContent = state === 'admitted' ? view.roster.join(' · ') : 'Your place has been released.'
    $('practice').hidden = state !== 'admitted'
    if (state === 'admitted') band.jingle(67, 74, 79)
  }
  if (state === 'returned') {
    panel.close()
    const unlock = !player.unlocked(2)
    player.award(result)
    hint('+' + result.bells + ' ' + plural(result.bells) + (unlock ? ' · Snow Queen unlocked!' : ' for the team!'))
    band.jingle(74, 78, 81, 86, 91)
    scene.celebrate()
  }
  if (state === 'queued') {
    band.jingle(74, 79)
    hint('Explore while you wait!')
  }
  if (state === 'idle' && last === 'queued') hint('You’re out of the queue.')
  if (state === 'idle' && last === 'disconnected') hint('Welcome back! Join when you’re ready.')
  last = state
}

function update() {
  const ms = now()
  const view = room.view(ms)
  const { state, demo, rooms, queue, nextStart, result } = view
  const playing = state === 'admitted', away = state === 'disconnected', queued = state === 'queued'
  if (state !== last) transition(view)
  const seconds = at => Math.ceil((at - ms) / 1000) + 's'
  const stamp = [state, view.round, demo, queue.length, seconds(nextStart)].join('-')
  if (stamp === lastUpdate) return
  lastUpdate = stamp
  const seats = view.capacity * rooms.length
  $('inside').textContent = rooms.reduce((n, r) => n + r.roster.length, 0) + '/' + seats + ' inside'
  $('mode').textContent = demo ? 'Demo priority' : 'Local rehearsal'
  $('curtain').hidden = !(playing || away)
  $('floor').hidden = playing || away
  $('total').textContent = player.bells
  $('total').setAttribute('aria-label', player.bells + ' ' + plural(player.bells) + ' earned')
  const position = 'You’re #' + view.position + ' in line'
  $('status').textContent = playing ? 'Packing gifts…' : away ? 'Offline' : queued ?
    position : result ? 'Welcome back!' : queue.length + (queue.length === 1 ? ' elf' : ' elves') + ' in line'
  $('clock').textContent = playing ? 'Back in ' + seconds(view.endsAt) : queued ?
    'Your turn in ' + seconds(view.turnAt) + (view.turnAt !== nextStart ? ' · Next in ' + seconds(nextStart) : '') :
    'Next shift in ' + seconds(nextStart)
  for (const button of [$('queue'), $('join')]) {
    button.disabled = false
    button.classList.toggle('leave', queued)
    button.dataset.action = playing ? 'skip' : away ? 'reconnect' : queued ? 'leave' : 'join'
    button.textContent = playing ? 'Skip to result' : away ? 'Reconnect' : queued ? 'Leave queue' :
      result ? 'Queue again' : 'Join queue'
  }

  $('place').hidden = !queued
  $('place').textContent = queued ? position + ' · ' + seconds(view.turnAt) : ''
  if (!$('controls').hidden) {
    $('full').disabled = queued || playing || away
    $('full').textContent = view.full ? 'Switch to one room of 2' : 'Try 3 rooms of 8'
    $('priority').setAttribute('aria-pressed', String(demo))
    $('priority').textContent = 'Demo priority · ' + (demo ? 'On' : 'Off')
    $('explain').textContent = demo ? 'You get first place when you queue.' : 'The first elf in line goes first.'
    $('advance').textContent = playing ? 'Skip to result' : 'Start next shift now'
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
    $('line').textContent = queue.join(' · ') || 'Nobody yet'
  }

}

function frame(time) {
  update()
  const busy = $('floor').hidden
  if (time - lastMix > 65) {
    band.mix(scene.me.x, scene.me.y, busy)
    lastMix = time
  }
  if (!busy) {
    if (now() >= hintUntil) {
      $('hint').textContent = matchMedia('(pointer: coarse)').matches ? 'Tap the floor to walk' : 'Click to walk or use the arrow keys'
      hintUntil = Infinity
    }
    scene.draw(time, player.outfit, band.mouth(), reduced.matches)
  }
  requestAnimationFrame(frame)
}

try {
  scene = await lodge($('floor'), interact)
  start = performance.now()
  requestAnimationFrame(frame)
} catch (error) {
  console.error(error)
  $('hint').textContent = 'Couldn’t load the elves.'
  $('queue').textContent = 'Reload'
  $('queue').disabled = false
  $('queue').onclick = () => location.reload()
}
