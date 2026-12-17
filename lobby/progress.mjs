export function wardrobe({ live = false } = {}) {
  const key = live ? 'shipmas-lobby-live-v1' : 'shipmas-lobby-rehearsal-v1'
  let lastRound
  let outfit = 0, bells = 0, jingled = false, finishedShift = false
  const unlocked = look => look === 0 || (look === 1 && jingled) || (look === 2 && finishedShift)
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (saved) {
      if (Number.isSafeInteger(saved.bells) && saved.bells > 0) bells = saved.bells
      jingled = saved.jingled === true
      finishedShift = saved.finishedShift === true || bells > 0
      if (live) lastRound = saved.lastRound
      if (unlocked(saved.outfit)) outfit = saved.outfit
    }
  } catch {
    // A blocked store or a broken save still allows a fresh rehearsal.
  }

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ outfit, bells, jingled, finishedShift, lastRound }))
    } catch {
      // Progress remains available in this tab.
    }
  }

  return {
    get outfit() { return outfit },
    get bells() { return bells },
    unlocked,
    wear(look) {
      if (!unlocked(look)) return
      outfit = look
      save()
    },
    ring() {
      jingled = true
      save()
    },
    award(result) {
      if (live && lastRound === result.round) return false
      if (live) lastRound = result.round
      finishedShift = true
      bells += result.bells
      save()
      return true
    },
  }
}
