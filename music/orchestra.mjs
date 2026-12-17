import { sin, fall, rise, rate } from './wave.mjs'

// A table is one cycle of the instrument at one pitch. Each body resonance
// weights nearby harmonics. The same violin changes colour up the fingerboard.
function body(f, slope, resonances, even = 1) {
  const table = new Float32Array(2048)
  let power = 0
  for (let h = 1; h <= 56 && h * f < 9600; h++) {
    let amp = .42
    for (const [centre, width, weight] of resonances) {
      amp += weight * Math.exp(-(((f * h - centre) / width) ** 2))
    }
    amp *= (h % 2 ? 1 : even) / h ** slope
    power += amp * amp
    for (let j = 0; j < table.length; j++) {
      table[j] += amp * sin(h * j / table.length + .017 * h * h)
    }
  }
  const level = .81 / Math.sqrt(power)
  for (let i = 0; i < table.length; i++) table[i] *= level
  return p => table[(p * 2048) & 2047]
}

// Bow, air and mallet noise, coloured by a damped resonator.
function resonator(centre, damping) {
  let a = 0, b = 0
  const k = 2 * Math.sin(Math.PI * centre / rate)
  return n => {
    a += k * b
    b += k * (n - a - damping * b)
    return b
  }
}

function section(resonances, attack, slope, choir = false) {
  return {
    length: 2.6, release: choir ? .31 : .16,
    tone(f) {
      const wave = body(f, slope, resonances)
      const rosin = resonator(choir ? 870 : 2400, .63)
      return (t, n) => {
        // Independently drifting desks. They start together and pull apart.
        const e = rise(t, attack)
        const p = f * (t - .00024 * rise(t, .029))
        const v = f * (choir ? .00018 : .000235) * rise(t, .145)
        const a = wave(p + v * sin(5.73 * t))
        const b = wave(.9964 * p + .16 + v * sin(5.1 * t + .33))
        const c = wave(1.0031 * p - .13 - v * sin(6.2 * t))
        const d = wave(.9919 * p - .18 + v * sin(5.32 * t + .17))
        const g = wave(1.0069 * p + .21 + v * sin(4.85 * t + .7))
        const edge = rosin(n) * (choir ? .016 : .026 + .096 * fall(t, .055))
        const bow = choir ? .6 + .41 * rise(t, .29) : .89 + .18 * fall(t, .12) + .06 * sin(.93 * t)
        return e * bow * (.31 * a + .29 * (b + c) + .21 * (d + g) + edge)
      }
    },
  }
}

function wind(resonances, slope, even, air, vibrato) {
  return {
    length: 1.95, release: .075,
    tone(f) {
      const wave = body(f, slope, resonances, even)
      const breath = resonator(Math.min(5100, f * 3.1), .57)
      return (t, n) => {
        const tongue = fall(t, .04)
        const p = f * (t - .00031 * rise(t, .018) + vibrato * .00021 * sin(5.22 * t) * rise(t, .13))
        return rise(t, .009) * (.78 + .22 * tongue + .041 * sin(t * 5.2))
          * (wave(p) + air * breath(n) * (.28 + tongue))
      }
    },
  }
}

function bellMetal(resonance, attack, edge) {
  return {
    length: 2.15, release: .11,
    tone(f) {
      const warm = body(f, 1.61, [[resonance, resonance * .73, 1.23]])
      const brassy = body(f, .96, [[resonance, resonance * .75, 1.52], [2300, 1150, edge]])
      return t => {
        const p = f * (t - .0007 * rise(t, .018) + .00011 * sin(t * 5.4) * rise(t, .3))
        const flare = rise(t, .011) * (.43 + .55 * fall(t, .21))
        return rise(t, attack) * (.78 + .29 * fall(t, .23)) *
          ((1 - flare) * warm(p) + flare * (.66 * brassy(p) + .34 * brassy(p * 1.004 - .067)))
      }
    },
  }
}

export const orchestra = {
  violin: section([[455, 127, 1.45], [995, 275, 1], [2650, 710, 2.25]], .019, .93),
  viola: section([[390, 144, 1.4], [690, 173, 1.32], [1950, 675, 1.55]], .026, .98),
  cello: section([[188, 65, 1.05], [499, 176, 2.1], [1260, 490, 1.55]], .023, 1.06),
  basses: section([[109, 65, 1.6], [298, 130, 2.2], [750, 193, 1.25]], .03, 1.12),
  ah: section([[805, 123, 4.7], [1190, 132, 3.25], [2630, 210, 2.4]], .073, 1.19, true),
  oo: section([[405, 102, 4.7], [796, 126, 2.35], [2470, 190, .85]], .079, 1.37, true),
  flute: wind([[740, 420, .66]], 2.15, .92, .23, 1),
  piccolo: wind([[1600, 862, .7]], 1.65, 1.08, .112, .58),
  oboe: wind([[1270, 343, 2.37], [2340, 430, 1.12]], .92, .98, .062, .96),
  clarinet: wind([[490, 283, 1], [1450, 581, 1.04]], 1.03, .19, .067, .18),
  bassoon: wind([[503, 190, 3.1], [1230, 290, 1.17]], 1.04, .82, .081, .6),
  horn: bellMetal(511, .022, .82),
  trumpet: bellMetal(1190, .009, 2.1),
  trombone: bellMetal(688, .012, 1.77),
  tuba: bellMetal(227, .018, .37),
  harp: {
    length: 2.38, release: .29,
    tone: f => (t, n) => {
      const p = f * t + .015 * rise(t, .004)
      const pluck = .12 * n * fall(t, .009)
      return rise(t, .0018) * (pluck + fall(t, .48) * (.46 * sin(p) + .26 * sin(p * 1.0016))
        + .36 * sin(2.003 * p) * fall(t, .22) + .13 * sin(3.008 * p) * fall(t, .18)
        + .12 * sin(5.018 * p) * fall(t, .048) + .11 * sin(7.033 * p) * fall(t, .025))
    },
  },
  glock: {
    length: 2.45, release: .25,
    tone: f => t => {
      const p = t * f
      return rise(t, .001) * (.64 * sin(p) * fall(t, .52)
        + .19 * sin(2.76 * p) * fall(t, .23) + .19 * sin(5.403 * p) * fall(t, .093))
    },
  },
  timpani: {
    length: 1.49, release: .19,
    tone(f) {
      const mallet = resonator(488, .3)
      return (t, n) => {
        const p = f * t + .085 * rise(t, .018)
        return rise(t, .002) * (.67 * sin(p) * fall(t, .37)
          + .34 * sin(1.504 * p) * fall(t, .29) + .22 * sin(1.988 * p) * fall(t, .18)
          + .15 * sin(2.46 * p) * fall(t, .141) + mallet(n) * .69 * fall(t, .031))
      }
    },
  },
  cymbal: {
    length: 2.2,
    tone() {
      const top = resonator(6320, .19), rim = resonator(2880, .3)
      return (t, n, high) => rise(t, .003) * (.36 * high * fall(t, .35)
        + .25 * top(n) * fall(t, .21) + .36 * rim(n) * fall(t, .54))
    },
  },
}
