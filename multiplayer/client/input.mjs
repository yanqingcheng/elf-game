import { judge, windowMs } from '../time.mjs'

// Keep just one editable action, so fast taps never leave a trail of moves.
// The server still gets one timed action per beat, exactly as for a direct hit.
export function beatInput({ timing, beats, length }, submit, indicate) {
  const split = timing.stocking.offsets.length
  let used = -1, pending, sent

  function queue(next) {
    pending = next
    indicate(next?.action)
  }

  function play(input, error) {
    if (pending) queue(null)
    used = input.beat
    sent = input
    submit({ beat:used, action:input.action, error })
  }

  function advance(ms) {
    if (!pending || ms < beats[pending.beat]) return
    const error = ms - beats[pending.beat]
    // A suspended tab must not replay an old command on a later beat.
    if (error > windowMs(pending.beat, length)) return queue(null)
    play(pending, error)
  }

  function press(action, ms) {
    advance(ms)
    const { beat, error, reason } = judge(ms, length)
    if (reason === 'frozen') return
    if (!reason && beat > used) return play({ beat, action }, error)

    const next = Math.max(used + 1, error < 0 ? beat : beat + 1)
    const end = ms < timing.warning ? split : beats.length
    if (next < end) queue({ beat:next, action })
  }

  function reject(beat, reason, ms) {
    // Only retry a definite late refusal. Never duplicate a slow confirmation,
    // overwrite a newer tap or carry a stocking command into shipping.
    if (reason !== 'late' || pending || sent?.beat !== beat || sent.retry) return false
    const next = beat + 1
    if (next === split || next >= beats.length || ms >= beats[next]) return false
    queue({ beat:next, action:sent.action, retry:true })
    return true
  }

  function confirm(beat) {
    used = Math.max(used, beat)
    if (pending && pending.beat <= used) queue(null)
  }

  return { press, advance, reject, confirm, clear:() => queue(null), get used() { return used } }
}
