import * as tutorial from '../shared/dispatch.mjs'
import { response } from './guidance.mjs'

// Seed 1's two deliveries, spaced out so a newcomer can follow each gesture.
// Run through the normal reducer, including every idle beat on slow frames.
export function createExample() {
  const round = createRound(1)
  const moves = [
    [1,'use'], [3,'up'], [5,'up'], [7,'left'], [9,'use'], [11,'up'],
    [18,'use'], [22,'down'], [24,'down'], [26,'right'], [28,'down'],
    [30,'use'], [32,'up'], [34,'use'], [36,'left'], [38,'up'], [40,'up'], [44,'use'],
  ]
  let index = 0
  return {
    frame(clock) {
      let gesture
      while (index < moves.length && moves[index][0] <= clock.beat) {
        const [beat, action] = moves[index++]
        const reply = round.act(beat, action)
        gesture = { action, text: reply.text }
      }
      return { ...round.frame(clock), gesture }
    },
  }
}

// Keep late taps possible until the window closes. Only an arrival can be
// announced before the action. Supply and the final score depend on that tap.
export function createRound(seed, rules = tutorial) {
  const { createGame, playerView, step } = rules
  const layout = rules.obstruction ? rules : undefined
  let state = createGame(seed)
  let view = playerView(state)
  let pending = []
  let announced = -1

  function advance(beat, action) {
    let feedback
    while (state.beat < beat && state.phase !== 'finished') {
      const next = state.beat + 1
      const act = next === beat && action
      const result = step(state, next, act ? [{ action }] : [])
      state = result.state
      view = playerView(state)
      if (act) feedback = response(view, action, result.events, layout)
      for (const event of result.events) {
        if (event.type === 'arrive' && announced === next) continue
        if (event.type === 'blocked' && feedback?.type === 'turn') pending.push({ type: 'turn' })
        else pending.push(event)
      }
    }
    return feedback
  }

  function frame({ closedBeat, beat, phase }) {
    advance(closedBeat)
    if (phase === 'shipping' && state.beat < beat && announced !== beat &&
        (view.phase === 'stocking' || view.incomingSleigh)) {
      const preview = step(state, beat)
      const arrival = preview.events.find(e => e.type === 'arrive')
      if (arrival) {
        announced = beat
        const { sleigh } = playerView(preview.state)
        view = { ...view, phase, sleigh, incomingSleigh: false }
        pending.push(arrival)
      }
    }
    const events = pending
    pending = []
    return { view, events }
  }

  return { frame, act: advance }
}
