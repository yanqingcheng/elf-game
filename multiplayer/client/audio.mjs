import { landmarkBand } from './landmarks.mjs'
import { createMusic } from '../../music/player.mjs'
import { audibleMs, warmScore } from '../../single-player/rhythm/index.mjs'
import { openingFor } from '../../single-player/rhythm/timeline.mjs'

export function soundtrack() {
  const tracks = new Map()
  let warming = warmScore()
  let ctx, music, output, landmarks, lastMix, muted = false
  function bell(notes = [880,1320]) {
    if (!output || ctx.state !== 'running') return
    for (const [i,note] of notes.entries()) {
      const at = ctx.currentTime + i * .075
      const oscillator = ctx.createOscillator(), gain = ctx.createGain()
      oscillator.frequency.value = note
      gain.gain.setValueAtTime(.1, at)
      gain.gain.exponentialRampToValueAtTime(.0001, at + .42)
      oscillator.connect(gain).connect(output)
      oscillator.start(at)
      oscillator.stop(at + .44)
    }
  }
  async function unlock() {
    try {
      const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext
      ctx ??= new Audio({ latencyHint:'interactive' })
      if (ctx.state !== 'running') await ctx.resume()
      if (!output) {
        const destination = ctx.createGain()
        destination.gain.value = muted ? 0 : 1
        destination.connect(ctx.destination)
        output = destination
      }
      bell()
      // Ring immediately on the gesture. A reconnect during warmup shares
      // the same worker and must not allocate a second set of buffers.
      if (warming) {
        const pcm = await warming
        if (!tracks.has('short')) tracks.set('short', createMusic(ctx, { destination:output, prepared:pcm?.prepared }))
        warming = null
      }
    } catch { /* The visual clock remains playable with sound unavailable. */ }
  }
  function stop() {
    music?.stop()
    landmarks?.stop()
    music = lastMix = null
  }
  function start(ms, length = 'short') {
    if (!output) return
    // Anchor before rendering. The player seeks past any missed opening knocks.
    const at = (audibleMs(ctx, performance.now()) - ms - openingFor(length)) / 1000
    if (!tracks.has(length)) tracks.set(length, createMusic(ctx, { length, destination: output }))
    const next = tracks.get(length)
    if (ms >= next.duration * 1000) return stop()
    if (music !== next) stop()
    music = next
    const zero = music.start({ at, countIn:true })
    landmarks ??= landmarkBand(ctx, output)
    landmarks.start(zero, music.timing, length)
    // Resync restarts the faders while the room is frozen between movements.
    if (lastMix) mix(lastMix)
  }
  function mix(view) {
    if (!music) return
    const other = view.elves.filter(e => e.seat !== view.elf.seat && e.held)
    lastMix = view
    music.setGifts(view.elf, [...view.gifts, ...other.map(e => ({...e.held,x:e.x,y:e.y}))])
    landmarks.mix(view)
  }
  return {
    unlock, start, bell, stop,
    state: () => muted ? 'muted' : ctx?.state ?? 'unavailable',
    mute() {
      muted = !muted
      if (output) output.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .01)
      return muted
    },
    mix,
  }
}
