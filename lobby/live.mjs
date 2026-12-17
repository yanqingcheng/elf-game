// The embedding co-op page owns the connection, queue, clock and warehouse.
// The lodge never admits a player or fabricates a result on a timer.
export function liveLobby(host, onPlaying) {
  let data, result, pending, deadline, returnAt
  let length = 'short'
  let revision = 0, playing = false
  let lastWalk = -Infinity, previous
  const clock = () => host.performance.now()
  const count = n => Number.isSafeInteger(n) && n >= 0
  const isLevel = value => value === 'short' || value === 'full'
  const send = (type, fields) => {
    if (host.parent !== host) host.parent.postMessage({ type, ...fields }, host.location.origin)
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
    const queues = count(msg.queues?.short) && count(msg.queues?.full) ? msg.queues : null
    if (msg.result && count(msg.result.bells) && msg.result.round != null &&
        result?.round !== msg.result.round) {
      result = { round: msg.result.round, bells: msg.result.bells }
      // Suggest Level 2 once per result so a later snapshot won't undo a replay choice.
      if (isLevel(msg.result.length)) {
        result.length = msg.result.length
        length = 'full'
      }
    }
    if (!queues) length = 'short'
    else if (msg.position && isLevel(msg.length)) length = msg.length
    if (pending === 'reconnect' || (pending === 'join' && msg.position) ||
        (pending === 'leave' && !msg.position)) pending = null
    const wait = Number.isFinite(msg.waitMs) ? Math.max(0, msg.waitMs) : 0
    returnAt = clock() + wait
    data = { queues, position: msg.position, total: msg.total, active: msg.active, online: msg.online,
      self: msg.self, elves: Array.isArray(msg.elves) ? msg.elves : data?.elves,
      demo: msg.demo === true, result, revision: ++revision }
    pause(false)
  })

  function choose(value) {
    if (data?.queues && !playing && !pending && !data.position && isLevel(value)) length = value
  }

  function act(action) {
    if (playing || pending) return
    if (action === 'reconnect') {
      send('reconnect')
      connect()
    } else if (data && action === (data.position ? 'leave' : 'join')) {
      pending = action
      deadline = clock() + 8000
      if (action === 'join') send('queue', { length })
      else send('unqueue')
    }
  }

  function view(ms) {
    if (pending && clock() >= deadline) pending = null
    const state = !data ? pending ? 'connecting' : 'disconnected' :
      data.position ? 'queued' : result ? 'returned' : 'idle'
    const nextStart = ms + Math.max(0, (returnAt || 0) - clock())
    return { ...data, live: true, length, state, pending, nextStart, turnAt: nextStart, playing }
  }

  function walk(x, y, look) {
    if (!data || playing || clock() - lastWalk < 340) return
    if (previous && previous.x === x && previous.y === y && previous.look === look) return
    previous = { type: 'walk', x, y, look }
    lastWalk = clock()
    host.parent.postMessage(previous, host.location.origin)
  }

  connect()
  return { view, act, walk, choose }
}
