const phases = {ready:'Get ready', stocking:'Wrapping', shipping:'Shipping', finished:'Complete'}

export function spectator(host, $, stopWalking) {
  const button = $('spectate'), back = $('back'), screen = $('watch'), board = $('broadcast')
  let renderer, loading, latest
  const request = active => host.parent.postMessage({type:'spectate', active}, host.location.origin)

  function close(notify) {
    if (screen.hidden) return
    screen.hidden = true
    $('floor').inert = false
    latest = null
    renderer?.stop()
    if (notify) {
      request(false)
      button.focus({preventScroll:true})
    }
  }

  function show(frame) {
    latest = frame
    const waiting = frame.phase === 'waiting'
    board.hidden = waiting || !renderer
    $('standby').hidden = !board.hidden
    $('standbyText').textContent = waiting ? 'No public game yet. The next one will appear here.' : 'Opening the warehouse…'
    $('watchTitle').textContent = waiting ? 'Spectating' : (frame.length === 'full' ? 'Level 2' : 'Tutorial') + ' · ' + phases[frame.phase]
    $('watchScore').textContent = waiting ? 'Public games only' :
      frame.elves.length + ' elves · ' + frame.bells + (frame.bells === 1 ? ' bell' : ' bells') + ' · 1s delay'
    if (waiting) renderer?.stop()
    else renderer?.draw(frame)
  }

  button.onclick = () => {
    stopWalking()
    $('floor').inert = true
    screen.hidden = false
    back.focus({preventScroll:true})
    show({phase:'waiting'})
    request(true)
    loading ??= import('./watch-board.mjs').then(m => m.watchBoard(board)).then(value => {
      renderer = value
      if (latest) show(latest)
    }).catch(() => {
      loading = null
      if (latest) $('standbyText').textContent = 'Couldn’t load the workshop. Close and try again.'
    })
  }
  back.onclick = () => close(true)
  host.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('panel').open) close(true)
  })
  host.addEventListener('message', event => {
    if (event.source !== host.parent || host === host.parent || event.origin !== host.location.origin) return
    const msg = event.data
    if (msg?.type === 'lodge') {
      // A previous gateway version cannot accept a spectate command.
      button.hidden = msg.spectate !== true
      if (button.hidden) close(false)
    }
    if (msg?.type === 'playing' || msg?.type === 'disconnected') {
      button.hidden = true
      close(false)
    }
    if (!screen.hidden && msg?.type === 'spectator') show(msg)
  })
  return { get active() { return !screen.hidden } }
}
