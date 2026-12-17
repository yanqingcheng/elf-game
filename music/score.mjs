import { roundTiming } from './timing.mjs'

// Two beats per bar. Each cell is a sixteenth, "." rests, "-" ties.
// The two themes are from Tchaikovsky's Op. 71a, IIb and IIc.
const plum = [
  '. . G5 E5 G5 - F#5 -',
  'D#5 - E5 - D5 D5 D5 -',
  'C#5 C#5 C#5 - C5 C5 C5 -',
  'B4 E5 C5 E5 B4 . . .',
  '. . G4 E4 G4 - F#4 -',
  'C5 - B4 - G5 G5 G5 -',
  'F#5 F#5 F#5 - E5 E5 E5 -',
  'D#5 F#5 E5 F#5 E5 - - .',
]
const trepak = [
  'G5 - G5 F#5 G5 - G5 .',
  'E5 - D5 - C5 - E5 -',
  'D5 - D5 C#5 D5 - D5 .',
  'B4 - A4 - G4 - B4 D5',
  'A4 - A4 D5 G4 - G4 D5',
  'F#4 - F#4 D5 A4 - A4 D5',
  'B4 - B4 D5 A4 - A4 D5',
  'A4 - G4 - A4 D5 E5 F#5',
]
const plumBass = 'E2 E2 B1 E2 A1 A1 E2 E2 C2 B1 A1 E2 B1 B1 B1 E2'
const plumChords = [
  'G3 B3 E4', 'B3 E4 G4', 'F#3 A3 D#4', 'G#3 B3 D4',
  'G3 A3 C#4', 'E3 A3 C4', 'G3 B3 E4', 'B3 E4 G4',
  'G3 C4 E4', 'F#3 A3 D#4', 'A3 C4 E4', 'G3 B3 E4',
  'F#3 A3 D#4', 'G3 B3 E4', 'F#3 A3 D#4', 'G3 B3 E4',
]
const danceBass = 'G1 D2 C2 E2 G1 D2 G1 B1 C2 E2 D2 F#2 G2 D2 D2 D2'
const danceChords = [
  'G3 B3 D4', 'B3 D4 G4', 'G3 C4 E4', 'G3 C4 E4',
  'G3 B3 D4', 'G3 B3 D4', 'G3 B3 D4', 'G3 B3 D4',
  'G3 C4 E4', 'G3 C4 E4', 'A3 D4 F#4', 'A3 C4 F#4',
  'G3 B3 D4', 'A3 D4 F#4', 'G3 B3 D4', 'A3 C4 F#4',
]

const names = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
function midi(note) {
  const [, name, sharp, octave] = /^([A-G])(#?)([0-8])$/.exec(note)
  return 12 * (Number(octave) + 1) + names[name] + sharp.length
}

function melody(cells, play) {
  const notes = cells.split(' ')
  if (notes.length !== 8) throw Error('Expected a 2/4 bar: ' + cells)
  for (let i = 0; i < 8; i++) {
    if (notes[i] === '.' || notes[i] === '-') continue
    let n = 1
    while (notes[i + n] === '-') n++
    play(i / 4, midi(notes[i]), n / 4)
  }
}

function pen(events, start, beat) {
  return (part, voice, at, key, volume, gate = 1, pan = 0) => {
    events.push({ part, voice, time: start + at * beat, key, volume, gate: gate * beat, pan })
  }
}

function steps(hit, i, shipping, end) {
  const drum = (voice, at, gain, pan = 0, key = 60) => hit('backing', voice, i + at, key, gain, 1, pan)
  drum('kick', 0, (shipping ? .46 : .414) * (i % 4 ? .88 : 1))
  drum('block', 0, i % 2 ? .082 : .115, 0, i % 4 ? 74 : 79)
  if (i % 2) drum('snare', 0, shipping ? .29 : .205)
  if (end) return
  drum('hat', .5, shipping ? .121 : .081, .22, 58)
  if (shipping || i % 4 === 2) drum('hat', .75, .058, -.26, 65)
  if (i % 8 === 6) drum('snare', .75, .078, -.24, 66)
  if (i % 8 === 7) {
    drum('block', .5, .15, -.2, 81)
    drum('block', .75, .11, .22, 86)
  }
  if (i % 4 === 0 || i % 4 === 3) hit('chimes', 'jingle', i + .48, 60, .095, 1, -.32)
}

// The lead and bass give an empty aisle a tune. Gifts bring the answers,
// octave flashes, extra harmony and the mechanical subdivisions.
function section(hit, bars, roots, chords, shipping, finish) {
  const bass = roots.split(' ').map(midi)
  for (let i = 0; i < 16; i++) {
    const last = finish && i === 15
    const chord = chords[i].split(' ').map(midi)
    steps(hit, i, shipping, last)
    hit('backing', 'bass', i, bass[i], .275, last ? .95 : .43)
    hit('backing', 'pizz', i, bass[i] + 12, .166, .53)
    if (!last && (shipping || i % 4 === 3)) {
      hit('backing', 'bass', i + .54, bass[i] + 12, .16, .32)
    }
    const accent = last || i % 4 === 0
    const off = !accent || (i % 8 === 4 && !shipping)
    const at = off ? i + .5 : i
    chord.forEach((key, j) => {
      const pan = (j - 1) * .41
      hit('brass', shipping ? 'brass' : 'pizz', at + j * .008, key,
        (accent ? .158 : .105) * (shipping ? .81 : 1.23), last ? .87 : accent ? .35 : .24, pan)
      if (i % 2 === 0 || last) {
        hit('strings', 'strings', i + j * .011, key, .073, last ? .97 : .86, pan + .1)
      } else {
        hit('strings', 'pizz', i + .25, key, .084, .31, pan - .1)
      }
    })
    if (last) continue
    hit('arcade', 'chip', i + .25, chord[1] + 12, .094, .21, -.47)
    hit('arcade', 'chip', i + .75, chord[2] + 12, .108, .2, .45)
    if (shipping) hit('arcade', 'chip', i + .5, chord[0] + 12, .1, .19, .04)
    if (i % 4 === 1 || i % 4 === 3) {
      hit('brass', 'reed', i + .015, chord[0], .129, .35, -.22)
      hit('brass', 'reed', i + .51, chord[1], .095, .29, -.18)
    }
  }
  bars.forEach((bar, b) => melody(bar, (at, key, length) => {
    const t = 2 * b + at
    const stress = length > .25 ? 1 : at === 0 ? .93 : .77
    if (shipping) {
      hit('backing', 'reed', t, key, .199 * stress, length * .81)
      hit('strings', 'strings', t, key - 12, .17 * stress, length * .88, .15)
      hit('chimes', 'celesta', t + .008, key + (at % 1 ? 0 : 12), .143 * stress, length, .27)
    } else {
      hit('backing', 'celesta', t, key, .269 * stress, length * 1.1)
      hit('chimes', 'celesta', t + .012, key + 12, .143 * stress, length, .18)
      hit('chimes', 'pizz', t, key - 12, .165 * stress, length, -.33)
    }
  }))
}

function stocking(hit) {
  section(hit, plum, plumBass, plumChords, false, true)
  // A bass-clarinet tumble in the space after the first question.
  for (const [i, key] of [55, 54, 52, 51].entries()) hit('brass', 'reed', 7.5 + i / 8, key, .192, .11, -.2)
  hit('backing', 'pizz', 15, 64, .2, .73)
}

function shipping(hit) {
  section(hit, trepak, danceBass, danceChords, true, false)
  const again = (part, voice, at, ...args) => hit(part, voice, at + 16, ...args)
  const last = [...trepak.slice(0, 7), 'A4 C5 B4 A4 G4 - - -']
  const cadence = [...danceChords.slice(0, 14), 'A3 C4 F#4', 'G3 B3 D4']
  section(again, last, danceBass.slice(0, -2) + 'G1', cadence, true, true)
  for (const at of [0, 16, 31]) {
    hit('backing', 'wash', at, 60, .196, 1, -.18)
    hit('chimes', 'jingle', at, 63, .173, 1, .27)
    hit('brass', 'brass', at, 67, .182, at === 31 ? .96 : .35)
  }
  for (const [i, key] of [74, 79, 83, 86].entries()) hit('chimes', 'celesta', 31 + i / 8, key, .14, .8, i * .24 - .36)
}

function crossing(events, t) {
  const cue = pen(events, t.warning / 1000, 1)
  for (let i = 0; i < 7; i++) {
    cue('backing', 'jingle', .12 + i * .255, 53 + i % 3 * 3, .091 + i * .047, 1, -.68 + i * .21)
  }
  cue('backing', 'rush', .75, 60, .27)
  for (const [i, ms] of t.countIn.entries()) {
    const at = (ms - t.warning) / 1000
    cue('backing', 'block', at, 79 + i * 2, .39)
    cue('backing', 'kick', at, 64, .25)
    cue('backing', 'celesta', at, [74, 78, 81][i], .13, .09)
  }
}

export function score(length = 'short', tempi) {
  if (length !== 'short') throw new RangeError('Only the short arrangement is scored so far')
  const timing = roundTiming(length, tempi)
  const events = []
  stocking(pen(events, 0, 60 / timing.stocking.bpm))
  crossing(events, timing)
  shipping(pen(events, timing.shipping.start / 1000, 60 / timing.shipping.bpm))
  const parts = ['backing', 'chimes', 'brass']
  for (const e of events) {
    if (e.part === 'strings') e.part = 'brass'
    if (e.part === 'arcade') e.part = 'chimes'
  }
  return { timing, parts, events: events.sort((a, b) => a.time - b.time), duration: timing.shipping.end / 1000 + 1.2 }
}
