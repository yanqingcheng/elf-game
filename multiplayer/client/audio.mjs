import { createMusic } from '../../music/player.mjs'
import { audibleMs } from '../../single-player/rhythm/index.mjs'
import { openingFor } from '../../single-player/rhythm/timeline.mjs'

export function soundtrack() {
  const tracks = new Map()
  let ctx, music, output, lastMix, muted = false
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
      ctx ??= new AudioContext({ latencyHint:'interactive' })
      if (ctx.state !== 'running') await ctx.resume()
      if (!output) {
        const destination = ctx.createGain()
        destination.gain.value = muted ? 0 : 1
        tracks.set('short', createMusic(ctx, { destination }))
        destination.connect(ctx.destination)
        output = destination
      }
      bell()
    } catch { /* The visual clock remains playable with sound unavailable. */ }
  }
  function stop() {
    music?.stop()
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
    music.start({ at, countIn:true })
    // Resync restarts the faders while the room is frozen between movements.
    if (lastMix) music.setGifts(...lastMix)
  }
  return {
    unlock, start, bell, stop,
    state: () => muted ? 'muted' : ctx?.state ?? 'unavailable',
    mute() {
      muted = !muted
      if (output) output.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .01)
      return muted
    },
    mix(view) {
      if (!music) return
      const other = view.elves.filter(e => e.seat !== view.elf.seat && e.held)
      lastMix = [view.elf, [...view.gifts, ...other.map(e => ({...e.held,x:e.x,y:e.y}))]]
      music.setGifts(...lastMix)
    },
  }
}
