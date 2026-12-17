import { createRound } from './round.mjs'

// One untimed shipment using the same seed, board and actions as the example.
// No clock, order preview or separate simulation. Only a matching tap advances.
const lesson = [
  ['use', 'Take the bear in the gold square', 'Tap Take or press Space'],
  ['up', 'Carry it toward the paper rolls', 'Move up one square ↑'],
  ['up', 'Stand between the rolls', 'Move up again ↑'],
  ['left', 'Turn to face the red roll', 'Press left ← to turn in place'],
  ['use', 'Wrap the bear in red stripes', 'Tap Wrap or press Space'],
  ['up', 'Go up to the striped arch', 'Move up ↑ to reveal the order'],
  ['use', 'Load the wrapped bear', 'Match! Tap Load or press Space'],
]

export function createPractice() {
  const round = createRound(1)
  let index = 0
  function act(action) {
    if (index >= lesson.length || action !== lesson[index][0]) return false
    // Reaching the arch skips the wait and opens the real London ticket.
    round.act(index === 6 ? 17 : index, action)
    index++
    return true
  }
  function frame() {
    const beat = index < 6 ? index - 1 : index === 6 ? 16 : 17
    const snapshot = round.frame({ beat, closedBeat: beat, phase: beat < 16 ? 'stocking' : 'shipping' })
    const [action, hint, feedback] = lesson[index] ?? [null, 'London delivered! Try Play timed.', 'Only taps on the gold pulse count.']
    return { ...snapshot, action, hint, feedback, step: Math.min(index + 1, lesson.length), total: lesson.length }
  }
  return { act, frame }
}
