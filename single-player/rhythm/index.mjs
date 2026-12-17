import { rate } from '../../music/kit.mjs'
import { createMusic, renderShort } from '../../music/player.mjs'
import { renderer } from '../../music/render.mjs'
import { frameAt, judgeAt, openingFor } from './timeline.mjs'
import { landmarkBand } from './landmarks.mjs'

// An output timestamp pairs a sample reaching the speakers with a DOM time.
// currentTime alone points ahead, to audio the device is still rendering.
export function audibleMs(context, now) {
  const stamp = context.getOutputTimestamp?.()
  if (context.state === 'running' && stamp?.performanceTime > 0) {
    return Math.min(context.currentTime * 1000,
      stamp.contextTime * 1000 + now - stamp.performanceTime)
  }
  return (context.currentTime - (context.baseLatency ?? 0) - (context.outputLatency ?? 0)) * 1000
}

function shipmentBell() {
  const events = [
    ['jingle', 60, 0, .48], ['celesta', 79, 0, .36],
    ['celesta', 83, .055, .33], ['celesta', 86, .11, .38],
  ].map(([voice, key, time, volume]) => ({ part: 'bell', voice, key, time, volume, gate: .5, pan: 0 }))
  const duration = .9
  const render = renderer({ events, parts: ['bell'], duration })
  return render(duration).layers.bell
}

function bellClip(context, [left, right]) {
  const buffer = context.createBuffer(2, left.length, rate)
  buffer.copyToChannel(left, 0)
  buffer.copyToChannel(right, 1)
  return buffer
}

// Use this module as its own worker entry so the static build stays self-contained.
// Transferring all eight channels gives the main thread ownership without copying.
if (typeof DedicatedWorkerGlobalScope !== 'undefined' && self.location.href === import.meta.url) {
  const prepared = renderShort()
  const bell = shipmentBell()
  const channels = [...Object.values(prepared.layers).flat(), ...bell]
  self.postMessage({ prepared, bell }, channels.map(channel => channel.buffer))
}

export function warmScore() {
  return new Promise(resolve => {
    const worker = new Worker(import.meta.url, { type: 'module' })
    const finish = data => {
      clearTimeout(timeout)
      worker.terminate()
      resolve(data)
    }
    const timeout = setTimeout(() => finish(null), 15000)
    worker.onmessage = event => finish(event.data)
    worker.onmessageerror = worker.onerror = () => finish(null)
  }).catch(() => null) // Workers blocked or unsupported. Render normally on Play.
}

function clickBar(context, bpm) {
  const step = 60 / bpm
  const events = [0, 1, 2, 3].map(i => ({
    part: 'click', voice: 'block', key: i === 0 ? 92 : 84,
    time: i * step, volume: i === 0 ? .28 : .18, gate: .06, pan: 0,
  }))
  const duration = 4 * step
  return bellClip(context, renderer({ events, parts: ['click'], duration })(duration).layers.click)
}

export function createRhythm({ leadMs = 125, earlyMs = 90, lateMs = 90, delayMs = 0, landmarks = false } = {}) {
  const timing = { leadMs, earlyMs, lateMs }
  const tracks = new Map()
  const clicks = new Map()
  const clickNodes = []
  let context, output, music, bellBuffer, ringing, band, clickGain
  let muted = false, clickEnabled = false, offsetMs = delayMs
  let run = 0
  let audio = false
  let zero, elapsed, used, closed
  let warming

  function prepare() {
    if (!tracks.has('short')) warming ??= warmScore()
  }

  async function unlock() {
    const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext
    if (!Audio) return false
    try {
      context ??= new Audio({ latencyHint: 'interactive' })
      if (context.state !== 'running') await context.resume()
      return context.state === 'running'
    } catch { return false }
  }

  function stopClicks() {
    for (const node of clickNodes) {
      node.stop()
      node.disconnect()
    }
    clickNodes.length = 0
  }

  function startClicks(zeroSec, scoreTiming) {
    stopClicks()
    if (!clickEnabled || !context || !output) return
    if (!clickGain) {
      clickGain = context.createGain()
      clickGain.connect(output)
    }
    clickGain.gain.setValueAtTime(1, context.currentTime)
    for (const movement of [scoreTiming.stocking, scoreTiming.shipping]) {
      const start = zeroSec + movement.start / 1000
      const end = zeroSec + movement.end / 1000
      if (context.currentTime >= end) continue
      if (!clicks.has(movement.bpm)) clicks.set(movement.bpm, clickBar(context, movement.bpm))
      const source = context.createBufferSource()
      source.buffer = clicks.get(movement.bpm)
      source.loop = true
      source.connect(clickGain)
      const when = Math.max(start, context.currentTime)
      source.start(when, (when - start) % source.buffer.duration, end - when)
      clickNodes.push(source)
    }
  }

  function stop() {
    run++
    music?.stop()
    music = null
    band?.stop()
    stopClicks()
    ringing?.stop()
    ringing = null
    audio = false
    zero = undefined
    elapsed = -Infinity
    used = closed = -1
  }

  // Call from the start gesture. Keep one unlocked context across rounds.
  async function start(length = 'short') {
    const openingMs = openingFor(length)
    stop()
    timing.length = length
    const round = run
    const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext
    if (Audio) {
      try {
        context ??= new Audio({ latencyHint: 'interactive' })
        if (context.state !== 'running') await context.resume()
      } catch (error) {
        console.warn('Audio unavailable. Playing with visual cues.', error)
      }
    }
    if (round !== run) return false
    audio = context?.state === 'running'
    if (audio) {
      if (!output) {
        output = context.createGain()
        output.gain.value = muted ? 0 : 1
        output.connect(context.destination)
      }
      if (!tracks.has(length)) {
        const pcm = length === 'short' ? await warming : null
        if (round !== run) return false
        tracks.set(length, createMusic(context, { length, destination: output, prepared: pcm?.prepared }))
        if (pcm) bellBuffer = bellClip(context, pcm.bell)
        if (length === 'short') warming = null
      }
      music = tracks.get(length)
      const zeroSec = music.start({ countIn: true })
      zero = zeroSec * 1000
      if (landmarks) {
        band ??= landmarkBand(context, output)
        band.start(zeroSec, music.timing, length)
      }
      startClicks(zeroSec, music.timing)
    } else {
      zero = performance.now() + openingMs
    }
    return audio
  }

  function time(now) {
    if (zero === undefined) return -openingFor(timing.length) - 500
    const ms = (audio ? audibleMs(context, now) - offsetMs : now) - zero
    // Output timestamp estimates can jitter. Never rewind the board.
    elapsed = Math.max(elapsed, ms)
    return elapsed
  }

  function frame() {
    const current = frameAt(time(performance.now()), { ...timing, usedBeat: used })
    closed = current.closedBeat
    return current
  }

  function judge(timeStamp) {
    const now = performance.now()
    const event = timeStamp > 1e12 ? timeStamp - performance.timeOrigin : timeStamp
    const ms = time(now) - Math.max(0, now - event)
    const result = judgeAt(ms, timing)
    if (!result.accepted) return result
    // A frame may already have committed an idle beat while the event waited.
    if (result.beat <= closed || result.beat <= used) {
      return { ...result, accepted: false, reason: result.beat === used ? 'used' : 'late' }
    }
    used = result.beat
    return result
  }

  function setMuted(value) {
    muted = value
    if (output) output.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, .008)
  }

  function setGifts(elf, gifts, sleigh) {
    if (!audio) return
    music.setGifts(elf, gifts)
    if (band) band.mix({ elf, sleigh })
  }

  function setDelay(ms) {
    if (Number.isFinite(ms)) offsetMs = Math.max(-250, Math.min(250, Math.round(ms)))
  }

  function setClick(value) {
    clickEnabled = Boolean(value)
    if (audio && music && zero !== undefined) startClicks(zero / 1000, music.timing)
    else stopClicks()
  }

  function bell() {
    if (!audio || muted) return
    ringing?.stop()
    bellBuffer ??= bellClip(context, shipmentBell())
    ringing = context.createBufferSource()
    ringing.buffer = bellBuffer
    ringing.connect(output)
    ringing.start()
  }

  return { prepare, unlock, start, stop, frame, judge, setMuted, setGifts, setDelay, setClick, bell }
}
