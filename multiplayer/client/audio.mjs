import { createMusic } from '../../music/player.mjs'
import { audibleMs } from '../../single-player/rhythm/index.mjs'

export function soundtrack() {
  let ctx, music, output, muted = false
  function bell(notes = [880,1320]) {
    if (ctx?.state !== 'running') return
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
      if (!music) {
        output = ctx.createGain()
        output.gain.value = muted ? 0 : 1
        output.connect(ctx.destination)
        music = createMusic(ctx, { destination: output })
      }
      bell()
    } catch { /* The visual clock remains playable with sound unavailable. */ }
  }
  function start(ms) {
    if (!music || ms >= music.duration * 1000) return
    // The player seeks forward if a rejoin lands after the first knock.
    music.start({ at:(audibleMs(ctx, performance.now()) - ms - 1500) / 1000, countIn:true })
  }
  return {
    unlock, start, bell, stop: () => music?.stop(),
    state: () => muted ? 'muted' : ctx?.state ?? 'unavailable',
    mute() {
      muted = !muted
      if (output) output.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .01)
      return muted
    },
    mix(view) {
      const other = view.elves.filter(e => e.seat !== view.elf.seat && e.held)
      music?.setGifts(view.elf, [...view.gifts, ...other.map(e => ({...e.held,x:e.x,y:e.y}))])
    },
  }
}
