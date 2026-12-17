// The same little sampler feeds Web Audio and the file bounce. Make each key group
// once, including the transient. Transposing a strike also changes its decay.
export const rate = 32000
const tau = 2 * Math.PI
const wave = new Float32Array(16384)
for (let i = 0; i < wave.length; i++) wave[i] = Math.sin(tau * i / wave.length)
const sin = turns => wave[(turns * 16384) & 16383]
const fall = (t, seconds) => Math.exp(-t / seconds)
const rise = (t, seconds) => 1 - fall(t, seconds)
const hz = key => 440 * 2 ** ((key - 69) / 12)

// Band-limited saw tables. Several detuned bows share one table per register.
const saws = new Map()
function saw(frequency) {
  const partials = Math.min(32, Math.floor(7800 / frequency))
  if (!saws.has(partials)) {
    const table = new Float32Array(4096)
    for (let k = 1; k <= partials; k++) {
      const level = 0.72 / k * (1 - 0.7 * (k / partials) ** 2)
      for (let i = 0; i < table.length; i++) table[i] += sin(k * i / 4096) * level
    }
    saws.set(partials, table)
  }
  const table = saws.get(partials)
  return phase => table[(phase * 4096) & 4095]
}

const voices = {
  // An inharmonic steel bar on a wooden resonator. The hammer disappears
  // almost instantly, leaving the unusually pure, quite soft pitch behind.
  celesta: {
    length: 2.1, release: .19,
    tone: f => (t, n) => {
      const p = f * t
      const wood = .17 * sin(.5 * p) * fall(t, .048)
      const bar = sin(p + .045 * sin(3.011 * p) * fall(t, .08)) * fall(t, .39)
        + .32 * sin(p * 4.036) * fall(t, .095) + .09 * sin(p * 6.57) * fall(t, .03)
      return (bar * .74 + wood + .12 * n * fall(t, .004)) * rise(t, .0013)
    },
  },
  // A pizzicato attack has both a pitch scoop and a much shorter upper string.
  pizz: {
    length: 1.1, release: .066,
    tone: f => (t, n) => {
      const p = f * t + .044 * rise(t, .007)
      return rise(t, .001) * (
        (.68 * sin(p) + .28 * sin(p * 2.004)) * fall(t, .14)
        + (.32 * sin(p * 2.999) + .21 * sin(p * 5.02)) * fall(t, .038)
        + .2 * n * fall(t, .006))
    },
  },
  bass: {
    length: 1.1, release: .035,
    tone: f => t => {
      const p = f * t + .065 * rise(t, .006)
      const buzz = sin(2 * p + .26 * sin(p) * fall(t, .046))
      return rise(t, .002) * fall(t, .48) * Math.tanh(
        1.06 * sin(p) + .54 * buzz + .32 * sin(3 * p) + .17 * sin(5.008 * p) * fall(t, .12))
    },
  },
  // Blown reed with a little square-wave edge. Let the vibrato start late.
  reed: {
    length: 1.7, release: .046,
    tone: f => (t, n) => {
      const p = f * t + f * .00015 * sin(5.6 * t) * rise(t, .14) - .035 * rise(t, .01)
      return rise(t, .005) * (.62 + .38 * fall(t, .089)) *
        (.75 * sin(p) + .26 * sin(3 * p) + .12 * sin(5 * p)
          + .15 * sin(2 * p) * fall(t, .18) + .08 * n * fall(t, .018))
    },
  },
  brass: {
    length: 1.65, release: .075,
    tone: f => {
      const tooth = saw(f)
      return t => {
        const p = f * (t - .00032 * rise(t, .02) + .00009 * sin(t * 4.8) * rise(t, .16))
        const rasp = tooth(p * 1.004) + tooth(p * .996 + .02)
        return rise(t, .009) * (.68 + .32 * fall(t, .17)) *
          (.45 * sin(p) + .25 * sin(p * 2) + (.19 + .17 * fall(t, .12)) * rasp)
      }
    },
  },
  strings: {
    length: 2.4, release: .14,
    tone: f => {
      const tooth = saw(f)
      return (t, n) => {
        const p = f * t
        const vibrato = f * .00016 * sin(5.25 * t) * rise(t, .085)
        return rise(t, .017) * (.81 + .19 * fall(t, .08)) * (
          .32 * tooth(p + vibrato) + .3 * tooth(.993 * p + .4)
          + .28 * tooth(1.005 * p - .13 - vibrato) + .27 * tooth(.998 * p + .17)
          + .24 * sin(p + vibrato) + n * .04 * fall(t, .056))
      }
    },
  },
  chip: {
    length: 1, release: .034,
    tone: f => {
      const tooth = saw(f)
      return t => {
        const p = t * f
        return rise(t, .002) * fall(t, .17) * (.5 * sin(p)
          + .4 * (tooth(p + .28 + .1 * sin(t * 4)) - tooth(p)))
      }
    },
  },
  kick: {
    length: .4,
    tone: () => (t, n) => {
      const p = 57 * t + 2.65 * rise(t, .021) + .91 * rise(t, .0024)
      return .93 * Math.tanh(1.56 * sin(p) + .31 * sin(2 * p) + .24 * sin(3 * p)) * fall(t, .089)
        + (.4 * n + .44 * sin(2240 * t)) * fall(t, .0038)
    },
  },
  snare: {
    length: .36,
    tone: () => (t, n, high) => {
      const p = 191 * t + .84 * rise(t, .012)
      const clap = (t % .011 < .004 && t < .035) ? 1 : .42
      return (.61 * sin(p) + .34 * sin(1.65 * p)) * fall(t, .052)
        + (n * clap + .47 * high) * fall(t, .083)
    },
  },
  block: {
    length: .14,
    tone: f => (t, n) => (.83 * sin(f * t) + .35 * sin(2.31 * f * t)) * fall(t, .021) + .46 * n * fall(t, .004),
  },
  hat: {
    length: .27,
    tone: () => (t, n, high) => (.85 * high + .15 * n) * fall(t, .035),
  },
  // A harness of slightly mismatched bells, each with its own rebound.
  jingle: {
    length: .58,
    tone: () => {
      const bells = [2218, 2743, 3367, 4130, 5198, 6151, 7838, 8760]
      return (t, n, high) => {
        let v = 0
        for (let k = 0; k < bells.length; k++) {
          const a = t - (k * 5 % 8) * .0041
          if (a > 0) v += .17 * sin(bells[k] * a) * fall(a, .036 + k * .009)
        }
        return v + .45 * high * fall(t, .067)
      }
    },
  },
  wash: {
    length: 1.4,
    tone: () => (t, n, high) => (.45 * n + .5 * high) * fall(t, .25),
  },
  rush: {
    length: 1.1,
    tone: () => {
      let wind = 0
      return (t, n) => {
        wind += (.04 + .27 * t * t) * (n - wind)
        return (wind + .13 * sin(165 * t + t * t * 234)) * t * t * Math.min(1, (1.1 - t) * 18)
      }
    },
  },
}

const bank = new Map()
export function sample(name, key) {
  const voice = voices[name]
  const base = Math.round(key / 4) * 4
  const id = name + base
  if (!bank.has(id)) {
    const pcm = new Float32Array(Math.ceil(voice.length * rate))
    const tone = voice.tone(hz(base))
    let seed = 7149 + base, last = 0
    for (let i = 0; i < pcm.length; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const noise = seed / 2147483648 - 1
      const end = Math.min(1, (pcm.length - i - 1) / (rate * .02))
      pcm[i] = tone(i / rate, noise, (noise - last) * .7) * end
      last = noise
    }
    bank.set(id, pcm)
  }
  return { pcm: bank.get(id), speed: 2 ** ((key - base) / 12), release: voice.release }
}
