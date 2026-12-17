import { harmony } from './phrases.mjs'

const pitch = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
function midi(note) {
  const [, name, sharp, octave] = /^([A-G])(#?)([0-8])$/.exec(note)
  return 12 * (Number(octave) + 1) + pitch[name] + sharp.length
}

function melody(cells, step, play) {
  const notes = cells.split(' ')
  if (notes.length !== 8) throw Error('Expected a 2/4 bar: ' + cells)
  for (let i = 0; i < 8; i++) {
    if (notes[i] === '.' || notes[i] === '-') continue
    let n = 1
    while (notes[i + n] === '-') n++
    play(i * step, midi(notes[i]), n * step)
  }
}

// A phrase has its own downbeat. All positions and gates are in elf steps.
export function desk(events, start, secondsPerStep) {
  function hit(part, voice, at, note, volume, gate = 1, pan = 0) {
    const key = typeof note === 'string' ? midi(note) : note
    events.push({ part, voice, time: start + at * secondsPerStep, key, volume, gate: gate * secondsPerStep, pan })
  }
  function run(part, voice, at, spacing, notes, level, gate, pan = 0) {
    notes.split(' ').forEach((note, i) => {
      if (note !== '.') hit(part, voice, at + i * spacing, note, level * (i % 2 ? .88 : 1), gate, pan)
    })
  }
  return { hit, run, shift: beats => desk(events, start + beats * secondsPerStep, secondsPerStep) }
}

function drums(hit, i, style, close) {
  const light = style === 'tiptoe' || style === 'snow'
  const drum = (voice, at, gain, pan = 0, key = 60) => hit('backing', voice, i + at, key, gain, 1, pan)
  // Keep the kick and the wooden toe of the same boot on the exact contact.
  drum('kick', 0, (light ? .38 : .447) * (i % 4 ? .88 : 1))
  drum('block', 0, i % 2 ? .089 : .129, 0, i % 4 ? 74 : 79)
  if (close) return
  if (style === 'snow') {
    if (i % 4 === 2) drum('snare', .014, .133, .1, 54)
    if (i % 2) drum('hat', .51, .066, .25)
    return
  }
  if (i % 2) drum('snare', .009, light ? .139 : .207)
  if (style === 'stomp' && i % 4 === 2) drum('snare', .52, .137, -.29, 53)
  drum('hat', .51, light ? .077 : .117, .22, 58)
  if (!light || i % 4 === 2) drum('hat', .76, .055, -.26, 65)
  if (i % 8 === 6) drum('snare', .75, .077, -.24, 66)
  if (i % 8 === 7) {
    drum('block', .5, .142, -.2, 81)
    drum('block', .75, .106, .22, 86)
  }
  if (i % 4 === 0 || i % 4 === 3) hit('chimes', 'jingle', i + .487, 60, .086, 1, -.32)
}

function lowerStrings(hit, i, bass, next, closing, style) {
  const hop = i % 2
  if (closing && hop) return
  const legato = style === 'snow' || style === 'soar'
  const gate = closing ? 1.69 : legato ? 1.35 : .69
  if (!hop || !legato) {
    hit('backing', 'bass', i, bass + (hop ? 12 : 0), hop ? .151 : .267, hop ? .39 : gate)
  }
  hit('backing', 'pizz', i, bass + 12, hop ? .118 : .149, .4)
  if (!hop) hit('strings', 'basses', i + .021, bass, .109, gate, .25)
  if (!closing && i % 4 === 3 && next && !legato) {
    hit('backing', 'bass', i + .68, next - 1, .131, .21)
  }
}

function upperStrings(hit, i, chord, closing, style) {
  const [low, mid, high] = chord
  if (i % 2 === 0) {
    const gate = closing ? 1.85 : style === 'tiptoe' ? .63 : style === 'rush' ? 1.17 : 1.9
    hit('strings', 'cello', i + .019, low, .084, gate, .51)
    hit('strings', 'viola', i + .023, mid, .092, gate, .16)
    hit('strings', 'violin', i + .011, high, .096, gate, -.48)
  } else if (!closing && style !== 'snow') {
    hit('strings', 'pizz', i + .52, high, .146, .28, -.43)
    hit('strings', 'pizz', i + .76, mid, .103, .17, .39)
  }
}

function winds(hit, i, chord, bass, closing, style) {
  if (closing && i % 2) return
  const [low, mid, high] = chord
  if (style === 'tiptoe' || style === 'snow') {
    if (style === 'tiptoe' && i % 2) {
      hit('brass', 'bassoon', i + .032, low, .112, .32, .12)
      hit('brass', 'clarinet', i + .045, mid, .08, .33, -.28)
      hit('brass', 'oboe', i + .067, high, .059, .23, .35)
    }
    if (i % 4 === 0) hit('brass', 'horn', i + .027, mid, .084, 1.56, -.24)
    return
  }
  const strong = closing || i % 8 === 0
  const level = strong ? .134 : .091
  const at = strong ? i : i + (i % 2 ? .021 : .52)
  const gate = closing ? 1.57 : strong ? .56 : .26
  hit('brass', 'trombone', at + .016, low, level, gate, .29)
  hit('brass', 'horn', at + .023, mid, level, gate, -.48)
  hit('brass', 'trumpet', at + .01, high, level * .81, gate, .12)
  if (strong || i % 4 === 2) hit('brass', 'tuba', i + .017, bass + 12, .106, gate, .42)
}

function toys(hit, i, chord, closing, style) {
  if (closing) return
  const twirl = i % 4 === 3 ? [2, 1, 0] : [0, 1, 2]
  if (style === 'snow' || style === 'soar') {
    for (let j = 0; j < 4; j++) {
      hit('arcade', 'harp', i + j / 4, chord[(j + i) % 3] + (j > 1 ? 12 : 0), .101, .84, .19 * j - .31)
    }
  } else if (i % 4 === 0 || i % 4 === 3) {
    twirl.forEach((j, k) => {
      hit('arcade', 'chip', i + .26 + k / 4, chord[j] + 12, .069 + k * .01, .17, (j - 1) * .55)
    })
  } else {
    hit('arcade', 'chip', i + .51, chord[1] + 12, .09, .29, -.33)
  }
  if (i % 2 === 1) hit('chimes', 'harp', i + .51, chord[2] + 12, .128, .8, -.34)
}

// Give the head of the tune to a succession of soloists. It still reads
// on the bare backing, even if no gift instrument is in earshot.
const solos = {
  celesta: [.281, .98], flute: [.205, .91], oboe: [.178, .84], clarinet: [.195, .81],
  bassoon: [.223, .8], violin: [.248, .96], cello: [.232, .93], trumpet: [.18, .77],
  horn: [.201, .93], pizz: [.244, .87], harp: [.255, 1], chip: [.201, .88],
}

export function arrange({ hit }, phrase, style, leads, ending = false) {
  const roots = phrase.bass.split(' ').map(midi)
  const changes = phrase.chords.split(' ').map(name => harmony[name].split(' ').map(midi))
  const q = phrase.stepsPerQuarter
  const beats = phrase.tune.length * 2 * q
  if (roots.length * q !== beats || changes.length * q !== beats || leads.length !== phrase.tune.length) {
    throw Error('Harmony, bass and lead assignments must cover the phrase')
  }
  for (let i = 0; i < beats; i++) {
    const close = ending && i >= beats - q
    const j = Math.floor(i / q)
    const chord = changes[j], bass = roots[j]
    drums(hit, i, style, close)
    if (close && q === 1) {
      hit('backing', 'bass', i, bass, .263, .98)
      hit('strings', 'basses', i, bass, .14, 1.1, .2)
      chord.forEach((key, n) => {
        hit('brass', ['trombone', 'horn', 'trumpet'][n], i + n * .01, key, .122, 1.07, (n - 1) * .36)
      })
    } else {
      lowerStrings(hit, i, bass, roots[j + 1], close, style)
      upperStrings(hit, i, chord, close, style)
      winds(hit, i, chord, bass, close, style)
      toys(hit, i, chord, close, style)
    }
    if (style === 'soar' && i % 2 === 0) choir(hit, i, chord, 1.85, .087, 'ah')
  }
  phrase.tune.forEach((bar, b) => melody(bar, q / 4, (at, key, length) => {
    const t = 2 * q * b + at
    const stress = length > q / 4 ? 1 : at === 0 ? .96 : .83
    const voice = leads[b]
    const [level, articulation] = solos[voice]
    hit('backing', voice, t, key, level * stress, length * articulation)
    if (style === 'tiptoe') {
      hit('chimes', 'celesta', t + .012, key + 12, .129 * stress, length * .83, .18)
      hit('strings', 'pizz', t, key - 12, .151 * stress, length * .63, -.33)
    } else if (style !== 'snow') {
      hit('strings', key >= 72 ? 'viola' : 'cello', t + .014, key - 12, .155 * stress, length * .84, .31)
      hit('chimes', 'celesta', t + .008, key + (at % 1 ? 0 : 12), .116 * stress, length * .84, .27)
    }
  }))
}

export function choir(hit, at, chord, gate, level, vowel = 'oo') {
  chord.forEach((key, j) => hit('strings', vowel, at + j * .023, key + (j === 2 ? 12 : 0), level, gate, (j - 1) * .64))
}
