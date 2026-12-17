import { bootSolo } from '../../single-player/app.mjs'
import { wardrobe } from '../../lobby/progress.mjs'

const $ = id => document.getElementById(id)
const plaza = $('plaza')
const costumes = { tailor: $('tailor'), plum: $('plum'), snow: $('snow') }

let outfit = wardrobe({ solo: true }).outfit
let fromLodge = false
let roundSeq = 0
let pendingResult = null

// Gracefully retire old invite links (e.g. /#roomCode).
if (location.hash.length > 1) {
  history.replaceState(null, '', location.pathname + location.search)
  $('pitch').textContent = 'Multiplayer rooms have closed — enjoy solo play!'
}

function post(message) {
  plaza.contentWindow?.postMessage(message, location.origin)
}

function openLodge() {
  game.unlockAudio()
  game.stop()
  game.showScreen('lounge')
  if (!plaza.getAttribute('src')) {
    plaza.src = '../lobby/?solo=1'
    return
  }
  post({
    type: 'returned',
    result: pendingResult,
    best: game.getBest(),
    unlocked: game.isUnlocked(),
  })
  pendingResult = null
}

const game = bootSolo({
  costumes,
  getOutfit: () => outfit,
  startLabel: 'Play tutorial',
  onReady() {
    $('lodge').textContent = 'Enter Elf Lodge'
    $('lodge').disabled = false
  },
  onFinish({ score }) {
    const round = 'solo-' + Date.now() + '-' + (++roundSeq)
    const saved = wardrobe({ solo: true })
    saved.award({ round, bells: score })
    pendingResult = { round, bells: score }
  },
  onBack() {
    if (!fromLodge) return false
    fromLodge = false
    openLodge()
    return true
  },
})

window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== plaza.contentWindow) return
  const m = event.data
  if (m?.type === 'lodge-ready') {
    if ([0, 1, 2].includes(m.outfit)) outfit = m.outfit
    post({ type: 'sync', result: pendingResult, best: game.getBest(), unlocked: game.isUnlocked() })
    pendingResult = null
  }
  if (m?.type === 'outfit' && [0, 1, 2].includes(m.look)) {
    outfit = m.look
  }
  if (m?.type === 'play') {
    fromLodge = true
    if (m.practice) game.startPractice()
    else if (m.watch) game.startWatch()
    else game.start(m.level === 'full' ? 'full' : 'short')
  }
})

$('lodge').onclick = () => openLodge()
$('toLodge').onclick = () => { fromLodge = false; openLodge() }
$('exitLodge').onclick = () => {
  fromLodge = false
  post({ type: 'playing' })
  game.showScreen('home')
  $('lodge').focus({ preventScroll: true })
}
