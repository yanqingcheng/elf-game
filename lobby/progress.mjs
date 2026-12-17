export function wardrobe({ live = false, solo = false } = {}) {
  const key = solo ? 'shipmas-lobby-solo-v1' : live ? 'shipmas-lobby-live-v1' : 'shipmas-lobby-rehearsal-v1'
  const trackRound = live || solo
  let lastRound
  let outfit = 0, bells = 0, jingled = false, finishedShift = false
  const unlocked = look => look === 0 || (look === 1 && jingled) || (look === 2 && finishedShift)
  function load() {
    try {
      let raw = localStorage.getItem(key)
      let migrated = false
      if (!raw && solo) {
        raw = localStorage.getItem('shipmas-lobby-live-v1')
        migrated = Boolean(raw)
      }
      const saved = JSON.parse(raw)
      if (saved) {
        bells = Number.isSafeInteger(saved.bells) && saved.bells > 0 ? saved.bells : 0
        jingled = saved.jingled === true
        finishedShift = saved.finishedShift === true || bells > 0
        if (trackRound && !migrated) lastRound = saved.lastRound
        outfit = unlocked(saved.outfit) ? saved.outfit : 0
        if (migrated) save()
      }
    } catch {
      // A blocked store or a broken save still allows a fresh session.
    }
  }
  load()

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
    reload: load,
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
      if (trackRound && result.round != null && lastRound === result.round) return false
      if (trackRound) lastRound = result.round
      finishedShift = true
      bells += result.bells
      save()
      return true
    },
  }
}
