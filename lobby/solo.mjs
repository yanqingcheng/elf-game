// Offline local single-player controller for Elf Lodge.
// No WebSocket, no queue wait, and no simulated crowd.
export function soloLobby(host, onPlaying) {
  let result = null, revision = 0, playing = false
  let best = { short: 0, full: 0 }
  let unlocked = false
  const embedded = host.parent !== host

  const send = message => {
    if (embedded) host.parent.postMessage(message, host.location.origin)
  }

  function readLocalBest() {
    try {
      const s = Number(host.localStorage?.getItem('shipmas-best-short') || host.sessionStorage?.getItem('shipmas-best-short')) || 0
      const f = Number(host.localStorage?.getItem('shipmas-best-full') || host.sessionStorage?.getItem('shipmas-best-full')) || 0
      best = { short: Math.max(best.short, s), full: Math.max(best.full, f) }
      unlocked = unlocked || Boolean(host.localStorage?.getItem('shipmas-tutorial-complete')) || best.short > 0
    } catch {}
  }
  readLocalBest()

  function pause(value) {
    if (value === playing) return
    playing = value
    revision++
    onPlaying(playing)
  }

  host.addEventListener('message', event => {
    if (!embedded || event.source !== host.parent || event.origin !== host.location.origin) return
    const msg = event.data
    if (msg?.type === 'playing') {
      pause(true)
      return
    }
    if (msg?.type === 'returned' || msg?.type === 'sync') {
      if (msg.best) {
        best = { short: msg.best.short || 0, full: msg.best.full || 0 }
      }
      if (typeof msg.unlocked === 'boolean') unlocked = msg.unlocked
      if (msg.result && Number.isSafeInteger(msg.result.bells) && msg.result.round != null) {
        result = { round: msg.result.round, bells: msg.result.bells }
      }
      revision++
      if (msg.type === 'returned') pause(false)
    }
  })

  function launch(options = {}) {
    if (playing) return
    if (embedded) {
      pause(true)
      send({ type: 'play', ...options })
      return
    }
    const target = new URL('../single-player/index.html', host.location.href)
    if (options.level === 'full') target.searchParams.set('level', '2')
    host.location.href = target.href
  }

  function view() {
    return {
      solo: true,
      live: false,
      state: result ? 'returned' : 'idle',
      result,
      best,
      unlocked,
      rooms: [],
      queue: [],
      guests: [],
      capacity: 1,
      nextStart: 0,
      turnAt: 0,
      playing,
      revision,
    }
  }

  return {
    view,
    act() {},
    walk() {},
    launch,
    ready(outfit) { send({ type: 'lodge-ready', outfit }) },
    outfit(look) { send({ type: 'outfit', look }) },
    refreshBest() { readLocalBest(); revision++ },
  }
}
