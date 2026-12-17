// Give each tip a single turn. Interaction feedback (bells, wardrobe, queue)
// owns the toast until it expires and never gets cut off by the next tip.
export function tips({ state, live, solo }, touch) {
  const walk = touch ? 'Tap to walk · Map to explore' : 'Click to walk · WASD or arrows'
  if (solo) return [
    walk,
    'Tap the big door to start a solo shift.',
    'Tap the wooden sign for a Shipmas note.',
    'Walk over all five musical tiles.',
    'Ring the tree bell for an outfit.',
    walk,
  ]
  if (state === 'queued' && live) return [
    'Face a toy and tap Take.',
    'Face a paper roll to Wrap.',
    'Stand by the sleigh to see its order.',
    'Face the sleigh and Load the gift.',
    walk,
  ]
  if (state === 'idle' || state === 'returned') return [
    walk, 'Tap the big door or walk up to join.',
    live ? 'Tutorial first, then Level 2 together.' : 'Try the train or ring the tree bell.',
    'Walk over all five musical tiles.',
    'Ring the tree bell for an outfit.', walk,
  ]
  return [walk]
}
