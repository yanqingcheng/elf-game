// The embedding co-op page owns the connection, queue, clock and warehouse.
// The lodge never admits a player or fabricates a result on a timer.
export function liveLobby(host, onPlaying) {
  let data, result, pending, deadline, returnAt
  let revision = 0, playing = false
  let lastWalk = -Infinity, previous
  const clock = () => host.performance.now()
  const count = n => Number.isSafeInteger(n) && n >= 0
  const send = type => {
    if (host.parent !== host) host.parent.postMessage({ type }, host.location.origin)
  }

  function connect() {
    data = null
    previous = null
    pending = 'reconnect'
    deadline = clock() + 8000
    send('lodge-ready')
  }

  function pause(value) {
    if (value === playing) return
    playing = value
    onPlaying(playing)
  }

  host.addEventListener('message', event => {
    if (host.parent === host || event.source !== host.parent || event.origin !== host.location.origin) return
    const msg = event.data
    if (msg?.type === 'playing') {
      pending = null
      pause(true)
      return
    }
    if (msg?.type === 'disconnected') {
      data = pending = null
      pause(false)
      return
    }
    if (msg?.type !== 'lodge' || ![msg.position, msg.total, msg.online, msg.active].every(count)) return
    if (msg.result && count(msg.result.bells) && msg.result.round != null &&
        result?.round !== msg.result.round) {
      result = { round: msg.result.round, bells: msg.result.bells }
    }
    if (pending === 'reconnect' || (pending === 'join' && msg.position) ||
        (pending === 'leave' && !msg.position)) pending = null
    const wait = Number.isFinite(msg.waitMs) ? Math.max(0, msg.waitMs) : 0
    returnAt = clock() + wait
    data = { position: msg.position, total: msg.total, active: msg.active, online: msg.online,
      self: msg.self, elves: Array.isArray(msg.elves) ? msg.elves : data?.elves,
      demo: msg.demo === true, result, revision: ++revision }
    pause(false)
  })

  function act(action) {
    if (playing || pending) return
    if (action === 'reconnect') {
      send('reconnect')
      connect()
    } else if (data && action === (data.position ? 'leave' : 'join')) {
      pending = action
      deadline = clock() + 8000
      send(action === 'join' ? 'queue' : 'unqueue')
    }
  }

  function view(ms) {
    if (pending && clock() >= deadline) pending = null
    const state = !data ? pending ? 'connecting' : 'disconnected' :
      data.position ? 'queued' : result ? 'returned' : 'idle'
    const nextStart = ms + Math.max(0, (returnAt || 0) - clock())
    return { ...data, live: true, state, pending, nextStart, turnAt: nextStart, playing }
  }

  function walk(x, y, look) {
    if (!data || playing || clock() - lastWalk < 340) return
    if (previous && previous.x === x && previous.y === y && previous.look === look) return
    previous = { type: 'walk', x, y, look }
    lastWalk = clock()
    host.parent.postMessage(previous, host.location.origin)
  }

  connect()
  return { view, act, walk }
}
