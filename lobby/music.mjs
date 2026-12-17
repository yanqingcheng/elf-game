// A little waltz for plucked bass, music box and Mrs Claus. One row per bar:
// bass, two offbeat notes, then six eighths of melody. A zero ties a note.
const waltz = [
  [43, 59, 62, 71, 0, 74, 0, 79, 0],
  [47, 59, 62, 78, 0, 0, 74, 71, 0],
  [48, 60, 64, 72, 0, 76, 0, 79, 0],
  [50, 60, 66, 81, 0, 0, 0, 79, 78],
  [47, 59, 62, 79, 0, 74, 0, 71, 0],
  [40, 56, 62, 76, 0, 0, 74, 72, 71],
  [45, 60, 64, 69, 0, 72, 0, 76, 0],
  [50, 60, 66, 74, 0, 0, 0, 69, 0],
  [43, 59, 62, 71, 0, 74, 0, 79, 0],
  [47, 59, 62, 83, 0, 0, 81, 79, 0],
  [48, 60, 64, 81, 0, 79, 0, 76, 0],
  [49, 61, 64, 76, 0, 0, 0, 74, 76],
  [50, 59, 62, 79, 0, 74, 0, 71, 0],
  [45, 60, 64, 72, 0, 0, 71, 69, 0],
  [38, 60, 66, 74, 0, 69, 0, 66, 0],
  [43, 59, 62, 67, 0, 0, 0, 0, 0],
]

const eighth = .26
const hz = key => 440 * 2 ** ((key - 69) / 12)

function orchestra(context) {
  const master = context.createGain()
  master.gain.value = .65
  master.connect(context.destination)
  const part = (level, pan) => {
    const gain = context.createGain()
    gain.gain.value = level
    const side = context.createStereoPanner()
    side.pan.value = pan
    gain.connect(side).connect(master)
    return gain
  }
  const box = part(1, 0), voice = part(.06, .18), chimes = part(.22, -.24)
  // Just a little room sound behind the chimes and sung vowels.
  const echo = context.createDelay()
  echo.delayTime.value = 1.5 * eighth
  const tail = context.createGain()
  tail.gain.value = .17
  echo.connect(tail).connect(master)
  tail.connect(echo)
  chimes.connect(echo)
  voice.connect(echo)

  function note(bus, time, pitch, peak, length, wave = 'sine') {
    const osc = context.createOscillator()
    const env = context.createGain()
    osc.frequency.value = pitch
    if (typeof wave === 'string') osc.type = wave
    else osc.setPeriodicWave(wave)
    env.gain.setValueAtTime(0, time)
    const sing = bus === voice
    env.gain.linearRampToValueAtTime(peak, time + (sing ? .054 : .007))
    if (sing) {
      env.gain.linearRampToValueAtTime(peak * .84, time + length - .066)
      osc.detune.setValueAtTime(-32, time)
      osc.detune.linearRampToValueAtTime(0, time + .063)
      for (let t = .1; t < length; t += .025) {
        osc.detune.linearRampToValueAtTime(12 * Math.sin(t * 34), time + t)
      }
    }
    env.gain.exponentialRampToValueAtTime(.0001, time + length)
    osc.connect(env).connect(bus)
    osc.start(time)
    osc.stop(time + length)
  }

  const vowels = new Map()
  function sing(time, key, length, open) {
    const pitch = hz(key - 12)
    const id = key * 2 + Number(open)
    if (!vowels.has(id)) {
      // Two vowel formants move the emphasis between the voice's harmonics.
      const weights = Float32Array.from({ length: 17 }, (_, n) => {
        if (!n) return 0
        const formant = (f, width) => Math.exp(-(((pitch * n - f) / width) ** 2))
        return .4 / n + (open ? formant(770, 190) + .54 * formant(1220, 210)
          : formant(440, 120) + .35 * formant(885, 145)) + .12 * formant(2650, 330)
      })
      vowels.set(id, context.createPeriodicWave(new Float32Array(weights.length), weights))
    }
    note(voice, time, pitch, .22, length, vowels.get(id))
  }

  function bell(time, key, volume, bus = box) {
    for (const [ratio, level, decay] of [[1, 1, 1.3], [2.003, .37, .64], [3.04, .13, .25]]) {
      note(bus, time, hz(key) * ratio, level * volume, decay)
    }
  }

  const zero = context.currentTime + .045
  let tick = 0
  function schedule() {
    const t = context.currentTime
    tick = Math.max(tick, Math.ceil((t - zero) / eighth))
    for (; zero + tick * eighth < t + .24; tick++) {
      const time = zero + tick * eighth
      const bar = waltz[Math.floor(tick / 6) % waltz.length]
      const i = tick % 6
      if (i === 0) note(box, time, hz(bar[0]), .21, .83, 'triangle')
      if (i === 2 || i === 4) {
        for (const key of bar.slice(1, 3)) note(box, time, hz(key), .058, .44, 'triangle')
      }
      const key = bar[3 + i]
      if (key) {
        let beats = 1
        while (bar[3 + i + beats] === 0) beats++
        bell(time, key, .075)
        sing(time, key, beats * eighth, (tick % 3) !== 0)
      }
      if (i % 2) bell(time, bar[(i % 3)] + 24, .057, chimes)
    }
  }

  function mix(x, y, busy) {
    const t = context.currentTime
    const near = (a, b) => Math.max(0, 1 - Math.hypot(x - a, y - b) / 1300)
    voice.gain.setTargetAtTime(busy ? 0 : .065 + near(2430, 940) ** 2, t, .12)
    chimes.gain.setTargetAtTime(busy ? .12 : .19 + near(430, 880), t, .12)
    master.gain.setTargetAtTime(busy ? .39 : .65, t, .08)
    schedule()
  }

  function jingle(keys) {
    keys.forEach((key, i) => bell(context.currentTime + .01 + i * .1, key, .125))
  }

  function mouth() {
    const at = (context.currentTime - zero) / eighth
    if (at < 0 || context.state !== 'running') return 0
    const bar = waltz[Math.floor(at / 6) % waltz.length]
    let syllable = Math.floor(at % 6)
    while (!bar[syllable + 3]) syllable--
    return at % 6 > 5.58 ? 0 : syllable % 3 ? 2 : 1
  }
  return { mix, jingle, mouth }
}

export function music(button) {
  let context, band, enabled = true, paused = false
  function unlock(event) {
    if (!enabled || paused || button.contains(event?.target)) return
    if (!context) {
      try {
        context = new AudioContext()
        band = orchestra(context)
      } catch {
        button.disabled = true
        button.setAttribute('aria-pressed', 'false')
        button.setAttribute('aria-label', 'Sound unavailable')
        enabled = false
        return
      }
    }
    if (context.state !== 'running') context.resume()
  }
  button.onclick = () => {
    enabled = !enabled
    button.setAttribute('aria-pressed', String(enabled))
    if (enabled) unlock()
    else context?.suspend()
  }
  document.addEventListener('pointerdown', unlock)
  document.addEventListener('keydown', unlock)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) context?.suspend()
    else if (enabled && !paused) context?.resume()
  })
  return {
    pause(value) {
      paused = value
      if (paused) context?.suspend()
      else if (enabled && !document.hidden) context?.resume()
    },
    mix: (x, y, busy) => { if (enabled) band?.mix(x, y, busy) },
    jingle: (...keys) => { if (enabled) band?.jingle(keys) },
    mouth: () => enabled && band ? band.mouth() : 0,
  }
}
